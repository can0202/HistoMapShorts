# Architecture — HistoMap Shorts

## Overview

HistoMap Shorts is a local-first Tauri 2 desktop application for creating 9:16 (1080×1920) historical map short videos from structured Scene JSON.

```
apps/desktop (Tauri 2 + React 19 + Vite 8 + Tailwind CSS 4)
  ├─ src/            UI, Zustand/Immer store (M2+), i18n (vi/en), local Be Vietnam Pro font
  └─ src-tauri/      Rust host, tauri-plugin-shell (FFmpeg sidecar M3+), tauri-plugin-store
packages/
  ├─ core/           Zod schemas, constants (540x960 logical, safe area), timeline/validators (M1+)
  ├─ renderer/       Pure deterministic CanvasLike renderer + d3-geo + stickman rig (M1+)
  ├─ providers/      Typed LLM / TTS / Subtitle provider interfaces & implementations (M4-M5)
  └─ data/           GeoJSON/TopoJSON loaders, region pack manifest schema, disputed areas (M1/M5)
```

## Key Decisions (M0)

- **Logical Coordinate System:** `LOGICAL_W = 540`, `LOGICAL_H = 960`, scaled `×2` to `1080×1920` on export, matching `reference/player.html`.
- **Safe Area:** `top: 12%`, `bottom: 20%`, `right: 15%`, `left: 5%` exported from `@histomap/core`.
- **Renderer Isolation:** `@histomap/renderer` accepts `CanvasLike` and uses seeded PRNG (`createSeededRng`) with zero React/Tauri/DOM imports so it runs in both webview and Node tests.
- **TypeScript Toolchain:** `typescript ~5.9.3` is used alongside `typescript-eslint ^8.74.0` (avoiding `typescript 7.0.x` until `typescript-eslint` supports its native API).
- **Local Fonts:** `@fontsource/be-vietnam-pro` (SIL OFL 1.1) is bundled offline in the desktop frontend; no runtime font network requests.

## Performance Benchmarks

- **M3 (2026-12-05):** 20s 1080×1920 @ 30fps (600 frames, `@napi-rs/canvas` JPEG Q92 → `ffmpeg` 9.1 `libx264` `yuv420p` `-movflags +faststart`): **56.40s** (extrapolated ~169s for 60s, within the < 180s target).
