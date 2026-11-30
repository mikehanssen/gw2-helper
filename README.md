# GW Helper

Desktop companion app for Guild Wars 2. Sign in with one or more **full access** GW2 API keys and switch between accounts from the sidebar.

Built with Electron + React + TypeScript (electron-vite).

## Getting started

```bash
npm install
npm run dev        # launch with hot reload
npm run build      # production bundle in out/
npm test           # unit tests (vitest)
npm run typecheck
```

> If Electron fails with `Cannot read properties of undefined (reading 'whenReady')`, your shell has
> `ELECTRON_RUN_AS_NODE=1` set (common inside Electron-based IDEs/terminals). Run with
> `env -u ELECTRON_RUN_AS_NODE npm run dev`.

## Signing in

1. Create an API key with **all permissions** at <https://account.arena.net/applications>.
2. Paste it into the login screen. The app checks `/v2/tokeninfo` for full access and reads `/v2/account`.
3. Saved accounts appear on the login screen; each login re-verifies the key with the GW2 API.

Adding a key for an account that is already saved replaces (rotates) its stored key.

## Architecture

```
src/
  shared/     Zod schemas + IPC contract shared by all processes
  main/       Electron main process
    gw2/        GW2 API client and key/permission validation
    accounts/   Repository (JSON file), service, OS-keychain cipher
    ipc/        IPC handlers, all returning { success, data, error }
  preload/    Exposes a typed `window.gwHelper` API via contextBridge
  renderer/   React UI (login page, sidebar shell, feature pages)
```

### Security

- API keys never leave the main process. The renderer only ever receives `AccountSummary` objects.
- Keys are encrypted with Electron `safeStorage` (macOS Keychain / Windows DPAPI / libsecret). If secure
  storage is unavailable the app refuses to save keys rather than storing them in plain text.
- Account store: `<userData>/accounts.json`, written atomically with `0600` permissions.
- Renderer runs with `contextIsolation`, `sandbox`, no Node integration, a strict CSP, and navigation /
  `window.open` blocked (except an allowlist of GW2 sites, opened in the system browser).

## Adding a feature

1. Create a page component in `src/renderer/src/pages/`.
2. Register it in `src/renderer/src/features/feature-registry.ts` — it appears in the sidebar automatically.
3. If it needs GW2 data, add a client method in `src/main/gw2/gw2-client.ts`, a channel in
   `src/shared/ipc.ts`, a handler in `src/main/ipc/`, and expose it in `src/preload/index.ts`.
   The handler looks up the active account's key in the main process — never send the key to the renderer.
