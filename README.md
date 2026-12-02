# linzer-examples-desktop — Developer Snippet & Command Manager

[![CI](https://github.com/orlinzer/linzer-examples-desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/orlinzer/linzer-examples-desktop/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

A cross-platform **Developer Snippet & Command Manager** desktop application built with **Electron**, **React**, **TypeScript**, and **Vite**. Designed around Electron's hardened security architecture (`contextIsolation`, `sandbox`, typed preload IPC) with native OS dialogs, clipboard integration, keyboard shortcuts, and atomic local persistence.

## Architecture

```mermaid
flowchart LR
    Renderer["Renderer Process\n(React 19 + Vite Split-Pane UI)"] -->|Typed window.desktopApi| Preload["Sandboxed Preload Bridge\n(contextBridge.exposeInMainWorld)"]
    Preload -->|Typed IPC Channels| Main["Main Process\n(Electron IPC + Application Menu)"]
    Main --> Domain["Shared Domain & Validation\n(search, tags, import dedupe)"]
    Main --> Store["SnippetRepository Port"]
    Store --> JsonFile["v1: JsonFileSnippetRepository\n(atomic userData/snippets.json)"]
    Main --> OS["OS Capabilities\n(clipboard, native Save/Open dialogs)"]
    Store -.->|v2+ swap| Sqlite["v2+: SQLite FTS5 Store"]
```

## Key Features

- **3-Pane Desktop Workspace:** Sidebar filters (All, Favorites, Languages with live counts, Tag cloud), searchable snippet list, and a line-numbered code viewer & editor.
- **One-Click OS Clipboard Copy (`Ctrl/Cmd+Shift+C`):** Copies snippets via Electron's native `clipboard` API in the main process and tracks per-snippet usage counts.
- **Native File Import & Export (`Ctrl/Cmd+I` / `Ctrl/Cmd+E`):** Uses OS native Save/Open dialogs to export JSON backups and safely import external snippet files with deduplication.
- **Keyboard-First Navigation & Native Menu:** Built-in application menu and shortcuts (`Ctrl/Cmd+K` search, `Ctrl/Cmd+N` new snippet, `Ctrl/Cmd+Shift+C` copy).
- **Hardened Electron Security Defaults:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, strict CSP, and zero raw `ipcRenderer` exposure.
- **Zero-Friction Startup:** Auto-seeds useful developer commands (`git`, `docker`, `rust`, `typescript`, `sql`, `bash`, `yaml`) on first launch.

## Quickstart

```bash
npm install
npm start
```

For browser-only renderer preview on port `3300` (using an in-memory fallback adapter):

```bash
npm run dev:renderer
```

## Keyboard Shortcuts

| Shortcut               | Action                                         |
| ---------------------- | ---------------------------------------------- |
| `Ctrl/Cmd + K`         | Focus snippet search                           |
| `Ctrl/Cmd + N`         | Create new snippet                             |
| `Ctrl/Cmd + Shift + C` | Copy selected snippet to OS clipboard          |
| `Ctrl/Cmd + I`         | Import snippets from JSON (native file dialog) |
| `Ctrl/Cmd + E`         | Export snippets to JSON (native save dialog)   |

## Design Decisions & Trade-offs

| Decision                                   | Why                                                                                                                                     | Alternative Rejected                             | When to Revisit                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| **Hardened Preload + Typed IPC**           | Enforces strict privilege separation so the React renderer never touches Node.js or disk directly.                                      | Enabling `nodeIntegration: true`                 | Never — security baseline for all Electron apps                 |
| **Atomic JSON store in `userData` (`v1`)** | Zero native C++ addon compilation (`better-sqlite3` rebuilds) so `npm install && npm start` works smoothly on any laptop/CI.            | Bundling native SQLite addon in `v1`             | Libraries exceeding 10k+ snippets requiring SQLite FTS5 (`v2+`) |
| **Shared Pure Domain (`src/shared/`)**     | Validation, tag normalization, search, and import deduplication run identically in main/renderer and test in milliseconds under Vitest. | Duplicating logic across main and renderer       | Complex backend indexing pipelines                              |
| **Browser Preview Fallback Adapter**       | Enables fast UI iteration with Vite (`npm run dev:renderer`) even outside Electron.                                                     | Hard-crashing when `window.desktopApi` is absent | Purely native-only screens                                      |

## Verification

Run the exact CI pipeline locally:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

Observed results:

- **Tests:** 3 test files, 9/9 tests passing ([ipc.test.ts](./src/shared/ipc.test.ts), [snippets.test.ts](./src/shared/snippets.test.ts), [snippet-store.test.ts](./src/main/snippet-store.test.ts)).
- **Build:** Both Electron TypeScript (`tsconfig.main.json`) and Vite renderer (`vite build`) compile cleanly with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`).

## Roadmap (`v2+` Pluggable Extensions)

| `v1` Default                         | Planned `v2+` Extension                                                    |
| ------------------------------------ | -------------------------------------------------------------------------- |
| `JsonFileSnippetRepository`          | SQLite FTS5 repository for instant full-text search at scale               |
| Line-numbered plain monospace viewer | Syntax highlighting + template placeholder variables                       |
| Local `npm start`                    | Cross-platform installers (AppImage/deb, DMG, NSIS) via `electron-builder` |
| In-window shortcuts                  | System tray & global OS quick-paste launcher                               |

## License

This project is licensed under the [MIT License](./LICENSE).
