# linzer-examples-desktop

Cross-platform desktop application example built with **Electron**, **React**, **TypeScript**, and **Vite**.

## Stack

- **Desktop Runtime:** Electron (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`)
- **Renderer UI:** React 19 + Vite + TypeScript (`strict: true`, `noUncheckedIndexedAccess`)
- **IPC Architecture:** Typed preload bridge (`src/preload/index.ts`) and shared channel contracts (`src/shared/ipc.ts`)
- **Quality & Tests:** ESLint, Prettier, Vitest, GitHub Actions CI

## Quickstart

```bash
npm install
npm start
```

For renderer-only Vite dev server (port `3300`):

```bash
npm run dev:renderer
```

## Scripts

- `npm start` — build Electron main/preload + React renderer and launch Electron
- `npm run build` — compile Electron TypeScript and bundle React renderer
- `npm run dev:renderer` — start Vite renderer dev server on port `3300`
- `npm run lint` — run ESLint
- `npm run format:check` — check Prettier formatting
- `npm run typecheck` — run TypeScript checks for renderer and main/preload
- `npm test` — run Vitest unit tests

## License

This project is licensed under the [MIT License](./LICENSE).
