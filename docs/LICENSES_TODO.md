# Licenses & Compliance TODO

> **Rule:** Never bundle third-party data, fonts, models, or binaries without verifying their license and obligations first.

## 1. Fonts

- **Be Vietnam Pro** (`@fontsource/be-vietnam-pro`): **SIL Open Font License 1.1 (OFL-1.1)**. Allowed for bundling; preserve copyright & OFL license notice in distribution.

## 2. Video Encoding / FFmpeg (M3 / M6)

- Prototype uses `ffmpeg` with `libx264` (GPL).
- **Action before release (M6):** Review `libx264` GPL obligations vs. switching to OS hardware encoders (Windows Media Foundation, macOS VideoToolbox, NVENC) or LGPL FFmpeg builds. Require explicit user sign-off before packaging.

## 3. TTS Providers (M4)

- Prototype `reference/render.py` uses `edge-tts` (unofficial Edge read-aloud endpoint). **Do NOT ship `edge-tts` in production.**
- **VieNeu-TTS (`pnnbao97/VieNeu-TTS`):** Open-source versions (`v3-Turbo` and earlier) are licensed under **Apache-2.0** (free local or self-hosted server). Hosted cloud `api.vieneu.io` (v4+) is proprietary.
- **Piper TTS:** Engine is **MIT** licensed; verify individual `.onnx` voice model licenses before bundling any offline voice packs in M6.

## 4. Historical Region Packs & Map Data (M1 / M6)

- **Natural Earth** (110m/50m basemap): Public Domain.
- **Historical border packs:** Do NOT bundle any third-party historical border dataset until its license (`CC-BY`, `CC-BY-SA`, `ODbL`, etc.) and accuracy notes are reviewed and approved.

## 5. M6 Pre-Release Sign-Off Checklist

- [x] **Distribution Scope (2026-12-05):** Personal use only — running local `ffmpeg` (`libx264`) without public redistribution is approved by the owner. Revisit `libx264` GPL vs OS hardware encoders (`h264_mf` / `h264_videotoolbox` / `h264_nvenc`) only if distributing installers publicly later.
- [ ] Include `SIL OFL 1.1` notice for `@fontsource/be-vietnam-pro` if distributing installers publicly.
- [ ] Confirm no proprietary VieNeu v4 weights or third-party historical border packs are bundled if distributing installers publicly.
