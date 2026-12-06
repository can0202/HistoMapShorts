use serde::Deserialize;
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{sync_channel, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager, State};

const MAX_INFLIGHT_FRAMES: usize = 8;

struct ActiveExport {
    tx: Option<SyncSender<Vec<u8>>>,
    cancelled: Arc<AtomicBool>,
    worker: Option<JoinHandle<Result<(), String>>>,
    output_path: PathBuf,
}

#[derive(Default)]
pub struct ExportManager {
    active: Mutex<Option<ActiveExport>>,
}

#[tauri::command]
pub fn start_video_export(
    output_path: String,
    fps: u32,
    ffmpeg_path: Option<String>,
    state: State<'_, ExportManager>,
) -> Result<(), String> {
    if fps != 30 && fps != 60 {
        return Err(format!("Unsupported fps: {fps}. Allowed values: 30, 60."));
    }

    let out = PathBuf::from(&output_path);
    if out.extension().and_then(|e| e.to_str()) != Some("mp4") {
        return Err("Output path must end with .mp4".to_string());
    }
    if let Some(parent) = out.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create output directory: {e}"))?;
        }
    }

    let mut guard = state
        .active
        .lock()
        .map_err(|_| "Export state lock poisoned".to_string())?;
    if guard.is_some() {
        return Err("Another video export is already in progress.".to_string());
    }

    let ffmpeg_bin = ffmpeg_path
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "ffmpeg".to_string());

    let mut child = Command::new(&ffmpeg_bin)
        .args([
            "-y",
            "-loglevel",
            "error",
            "-f",
            "image2pipe",
            "-framerate",
            &fps.to_string(),
            "-vcodec",
            "mjpeg",
            "-i",
            "-",
            "-c:v",
            "libx264",
            "-vf",
            "scale=in_range=full:out_range=tv,format=yuv420p",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
        ])
        .arg(&out)
        .stdin(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn FFmpeg ({ffmpeg_bin}): {e}"))?;

    let mut stdin = child
        .stdin
        .take()
        .ok_or_else(|| "Failed to open FFmpeg stdin".to_string())?;

    let (tx, rx) = sync_channel::<Vec<u8>>(MAX_INFLIGHT_FRAMES);
    let cancelled = Arc::new(AtomicBool::new(false));
    let cancelled_worker = Arc::clone(&cancelled);
    let out_worker = out.clone();

    let worker = std::thread::spawn(move || -> Result<(), String> {
        while let Ok(frame_bytes) = rx.recv() {
            if cancelled_worker.load(Ordering::Relaxed) {
                break;
            }
            if let Err(err) = stdin.write_all(&frame_bytes) {
                if cancelled_worker.load(Ordering::Relaxed) {
                    break;
                }
                let _ = child.kill();
                let _ = child.wait();
                return Err(format!("Failed writing frame to FFmpeg: {err}"));
            }
        }

        drop(stdin);

        if cancelled_worker.load(Ordering::Relaxed) {
            let _ = child.kill();
            let _ = child.wait();
            let _ = std::fs::remove_file(&out_worker);
            return Err("Export cancelled by user.".to_string());
        }

        let output = child
            .wait_with_output()
            .map_err(|e| format!("Failed waiting for FFmpeg: {e}"))?;
        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let _ = std::fs::remove_file(&out_worker);
            return Err(format!("FFmpeg failed: {stderr}"));
        }
        Ok(())
    });

    *guard = Some(ActiveExport {
        tx: Some(tx),
        cancelled,
        worker: Some(worker),
        output_path: out,
    });

    Ok(())
}

#[tauri::command]
pub fn push_video_frame(
    request: Request<'_>,
    state: State<'_, ExportManager>,
) -> Result<(), String> {
    let bytes = match request.body() {
        InvokeBody::Raw(raw) => raw.clone(),
        InvokeBody::Json(_) => {
            return Err("Expected raw binary JPEG payload for video frame.".to_string());
        }
    };

    let tx = {
        let guard = state
            .active
            .lock()
            .map_err(|_| "Export state lock poisoned".to_string())?;
        let active = guard
            .as_ref()
            .ok_or_else(|| "No active video export session.".to_string())?;
        if active.cancelled.load(Ordering::Relaxed) {
            return Err("Export cancelled.".to_string());
        }
        active
            .tx
            .as_ref()
            .cloned()
            .ok_or_else(|| "Export frame channel already closed.".to_string())?
    };

    tx.send(bytes)
        .map_err(|_| "FFmpeg worker closed unexpectedly.".to_string())
}

#[tauri::command]
pub fn finish_video_export(state: State<'_, ExportManager>) -> Result<String, String> {
    let mut active = {
        let mut guard = state
            .active
            .lock()
            .map_err(|_| "Export state lock poisoned".to_string())?;
        guard
            .take()
            .ok_or_else(|| "No active video export session.".to_string())?
    };

    active.tx.take();
    if let Some(worker) = active.worker.take() {
        worker
            .join()
            .map_err(|_| "FFmpeg worker thread panicked.".to_string())??;
    }

    Ok(active.output_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn cancel_video_export(state: State<'_, ExportManager>) -> Result<(), String> {
    let mut active = {
        let mut guard = state
            .active
            .lock()
            .map_err(|_| "Export state lock poisoned".to_string())?;
        match guard.take() {
            Some(a) => a,
            None => return Ok(()),
        }
    };

    active.cancelled.store(true, Ordering::Relaxed);
    active.tx.take();
    if let Some(worker) = active.worker.take() {
        let _ = worker.join();
    }
    Ok(())
}

#[derive(Deserialize)]
pub struct VoiceTrackInput {
    pub path: String,
    pub start_sec: f64,
}

#[derive(Deserialize)]
pub struct MusicInput {
    pub path: String,
    pub volume: f64,
}

#[tauri::command]
pub fn save_cached_audio(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let cache_key = request
        .headers()
        .get("x-cache-key")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "Missing x-cache-key header.".to_string())?
        .to_string();

    let ext = request
        .headers()
        .get("x-ext")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("wav")
        .to_string();

    if !cache_key
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("Invalid audio cache key.".to_string());
    }
    let safe_ext = match ext.as_str() {
        "wav" => "wav",
        "mp3" => "mp3",
        _ => return Err("Unsupported audio extension.".to_string()),
    };
    let bytes = match request.body() {
        InvokeBody::Raw(raw) => raw.clone(),
        InvokeBody::Json(_) => return Err("Expected raw audio bytes.".to_string()),
    };

    let cache_dir = app
        .path()
        .app_cache_dir()
        .map_err(|e| format!("Failed to resolve app cache dir: {e}"))?
        .join("audio");
    std::fs::create_dir_all(&cache_dir)
        .map_err(|e| format!("Failed to create audio cache dir: {e}"))?;

    let target = cache_dir.join(format!("{cache_key}.{safe_ext}"));
    if !target.exists() {
        std::fs::write(&target, &bytes)
            .map_err(|e| format!("Failed to write cached audio: {e}"))?;
    }
    Ok(target.to_string_lossy().to_string())
}

#[tauri::command]
pub fn mix_video_audio(
    silent_video_path: String,
    output_path: String,
    voice_tracks: Vec<VoiceTrackInput>,
    music: Option<MusicInput>,
    duration_sec: f64,
    ffmpeg_path: Option<String>,
) -> Result<String, String> {
    let ffmpeg_bin = ffmpeg_path
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "ffmpeg".to_string());

    if voice_tracks.is_empty() && music.is_none() {
        std::fs::rename(&silent_video_path, &output_path)
            .map_err(|e| format!("Failed finalizing MP4 output: {e}"))?;
        return Ok(output_path);
    }

    let mut cmd = Command::new(&ffmpeg_bin);
    cmd.args(["-y", "-loglevel", "error", "-i", &silent_video_path]);

    let mut filters: Vec<String> = Vec::new();
    let mut voice_labels: Vec<String> = Vec::new();
    let mut input_idx: usize = 1;

    for track in &voice_tracks {
        cmd.args(["-i", &track.path]);
        let delay_ms = (track.start_sec * 1000.0).round().max(0.0) as u64 + 150;
        let label = format!("v{input_idx}");
        filters.push(format!(
            "[{input_idx}:a]adelay={delay_ms}|{delay_ms},volume=1.0[{label}]"
        ));
        voice_labels.push(format!("[{label}]"));
        input_idx += 1;
    }

    let music_idx = if let Some(m) = &music {
        cmd.args(["-stream_loop", "-1", "-i", &m.path]);
        let idx = input_idx;
        Some((idx, m.volume.clamp(0.0, 1.0)))
    } else {
        None
    };

    if !voice_labels.is_empty() {
        if let Some((m_idx, m_vol)) = music_idx {
            let voice_bus = if voice_labels.len() == 1 {
                format!("{}acopy[voicebus]", voice_labels[0])
            } else {
                format!(
                    "{}amix=inputs={}:normalize=0:duration=longest[voicebus]",
                    voice_labels.join(""),
                    voice_labels.len()
                )
            };
            filters.push(voice_bus);
            filters.push("[voicebus]asplit=2[vsc][vmix]".to_string());
            filters.push(format!("[{m_idx}:a]volume={m_vol}[musicraw]"));
            filters.push(
                "[musicraw][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[musicduck]"
                    .to_string(),
            );
            filters.push(
                "[vmix][musicduck]amix=inputs=2:normalize=0:duration=longest[aout]".to_string(),
            );
        } else if voice_labels.len() == 1 {
            filters.push(format!("{}acopy[aout]", voice_labels[0]));
        } else {
            filters.push(format!(
                "{}amix=inputs={}:normalize=0:duration=longest[aout]",
                voice_labels.join(""),
                voice_labels.len()
            ));
        }
    } else if let Some((m_idx, m_vol)) = music_idx {
        filters.push(format!("[{m_idx}:a]volume={m_vol}[aout]"));
    }

    cmd.args([
        "-filter_complex",
        &filters.join(";"),
        "-map",
        "0:v",
        "-map",
        "[aout]",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-t",
        &format!("{duration_sec:.3}"),
        "-movflags",
        "+faststart",
        &output_path,
    ]);

    let output = cmd
        .output()
        .map_err(|e| format!("Failed to execute FFmpeg audio mix: {e}"))?;
    let _ = std::fs::remove_file(&silent_video_path);

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("FFmpeg audio mix failed: {stderr}"));
    }

    Ok(output_path)
}
