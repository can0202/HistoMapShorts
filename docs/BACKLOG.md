# Backlog — HistoMap Shorts

## Planned Milestones (from AGENTS.md)

- **M1:** Core + Renderer (Scene JSON zod schema, easing/interpolation, `renderFrame`, `map`/`split`/`stickman`/`bigtext` templates, stickman rig, caption, safe area overlay, Natural Earth minimal Eurasia/Europe data, visual parity with `reference/demo-mongco.mp4`).
- **M2:** 3-column Editor UI, scene list, playback/scrubbing preview, template inspector, timeline, undo/redo (Zustand + Immer patches), `.hmproj` save/open, autosave, validator panel, Playwright UI tests.
- **M3:** FFmpeg sidecar export loop with binary IPC, backpressure, cancellation, progress, and `ffprobe` integration tests.
- **M4:** Official `VoiceProvider` (API key), audio cache, narration duration warnings, sentence subtitles, background music + ducking, audio mix export.
- **M5:** Anthropic `ScriptProvider`, JSON schema validation + self-repair, Assistant panel (`reviseScene` diff), Factcheck panel + export lock, disputed areas warnings, automatic `GIẢ ĐỊNH` label, title/description/hashtag suggestions, `sources.txt` export.
- **M6:** Interactive polygon map editor, 2 additional map skins, welcome screen + sample projects, Windows/macOS installers, license audit, user docs.

## Post-M6 Backlog

- Word-level karaoke subtitles via local `whisper.cpp` sidecar.
- Additional templates: `zoom` and `crosssection`.
- Batch video generation from topic list.
- Local offline TTS via Piper.
- Multi-language video content generation.
- Prebuilt historical events library.
