# HistoMap Shorts

Desktop app (Tauri 2 + React + TypeScript) for creating 9:16 (1080×1920) historical map short videos from structured data.

## Prerequisites

- **Node.js** >= 22
- **pnpm** >= 12
- **Rust toolchain** (`rustup`, `rustc`, `cargo`) + **WebView2** & **MSVC Build Tools** (Windows) for Tauri 2 desktop builds
- **FFmpeg** (required starting in Milestone M3 for video export)

## Setup

```powershell
pnpm install
```

## Development

- Run desktop app (Tauri 2 + Vite):
  ```powershell
  pnpm dev
  ```
- Run frontend only in browser (useful when Rust is not installed yet):
  ```powershell
  pnpm dev:web
  ```

## Quality Checks

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
```

Rust checks (requires Cargo):

```powershell
pnpm rust:fmt
pnpm rust:clippy
```

## Workspace Layout

- `apps/desktop`: Tauri 2 + React 19 + Vite 8 + Tailwind CSS 4 desktop app
- `packages/core`: Zod schemas, logical canvas/safe-area constants, validators
- `packages/renderer`: Pure deterministic Canvas2D + `d3-geo` renderer
- `packages/providers`: LLM, TTS, and subtitle provider interfaces
- `packages/data`: Geo data loaders, region pack manifests, disputed areas
- `reference/`: Original HTML/Python/JSON prototypes and reference MP4
- `docs/`: Architecture, backlog, license tracking, and fact-check policy
