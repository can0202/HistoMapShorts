mod export;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(export::ExportManager::default())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_store::init())
        .invoke_handler(tauri::generate_handler![
            export::start_video_export,
            export::push_video_frame,
            export::finish_video_export,
            export::cancel_video_export,
            export::save_cached_audio,
            export::mix_video_audio,
        ])
        .run(tauri::generate_context!())
        .expect("error while running HistoMap Shorts");
}
