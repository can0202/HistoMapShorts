# Licenses & Compliance TODO

> **Rule:** Never bundle third-party data, fonts, models, or binaries without verifying their license and obligations first.

## 1. Fonts

- **Be Vietnam Pro** (`@fontsource/be-vietnam-pro`): **SIL Open Font License 1.1 (OFL-1.1)**. Allowed for bundling; preserve copyright & OFL license notice in distribution.

## 2. Video Encoding / FFmpeg (M3 / M6)

- Prototype uses `ffmpeg` with `libx264` (GPL).
- **Action before release (M6):** Review `libx264` GPL obligations vs. switching to OS hardware encoders (Windows Media Foundation, macOS VideoToolbox, NVENC) or LGPL FFmpeg builds. Require explicit user sign-off before packaging.

## 3. TTS Providers (M4)

- Prototype `reference/render.py` uses `edge-tts` (unofficial Edge read-aloud endpoint). **Do NOT ship `edge-tts` in production.** Use official API-key TTS provider (e.g. Azure Speech / ElevenLabs / OpenAI TTS) or local Piper (verify Piper model licenses individually).

## 4. Historical Region Packs & Map Data (M1 / M6)

- **Natural Earth** (110m/50m basemap): Public Domain.
- **Historical border packs:** Do NOT bundle any third-party historical border dataset until its license (`CC-BY`, `CC-BY-SA`, `ODbL`, etc.) and accuracy notes are reviewed and approved.
