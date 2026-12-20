# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

GW Helper is an Electron + React + TypeScript (electron-vite) desktop companion for Guild Wars 2. Users sign in with
full-access GW2 API keys; the app reads the GW2 API (plus the wiki, dps.report, killproof.me and local arcdps logs).
`README.md` documents every screen, its endpoints, cache lifetimes and on-disk files. Read it before changing a feature
and keep it in sync.

## Commands

```bash
npm run dev                      # launch with hot reload
npm run build                    # production bundle in out/
npm run typecheck                # tsc for both tsconfig.node.json (main/preload/shared) and tsconfig.web.json (renderer/shared)
npm test                         # vitest run (all src/**/*.test.ts)
npx vitest run src/main/wallet/wallet-service.test.ts   # one file
npx vitest run -t "registerWalletHandlers"              # by test name
npm run dist:mac / dist:win      # package locally into release/
npm run recipes:generate         # regenerate Mystic Forge + merchant recipes from the wiki (crafting calculator)
```

- If Electron fails with `Cannot read properties of undefined (reading 'whenReady')`, the shell has
  `ELECTRON_RUN_AS_NODE=1` set: `env -u ELECTRON_RUN_AS_NODE npm run dev`.
- No linter or formatter is configured; match the surrounding style (no semicolons, single quotes, ~120 cols).
- Tests run in the `node` environment and only pick up `.test.ts` (no `.tsx` component tests). Logic worth testing
  lives in `src/shared/` or plain `.ts` modules.
- Releases are cut by pushing a `vX.Y.Z` (or `vX.Y.Z-beta.N`) tag; `.github/workflows/release.yml` runs typecheck +
  tests, then builds and publishes. The tag sets the app version. Builds are unsigned.

## Architecture

Three processes plus shared code, joined by path aliases (`@shared`, `@main`, `@renderer`). All imports use these
aliases with explicit `.ts`/`.tsx` extensions; there are no relative imports.

- **`src/shared/`**: Zod schemas, types and pure domain logic used by every process. `ipc.ts` is the IPC contract:
  `IPC_CHANNELS`, the `IpcResult<T>` envelope (`{ success, data, error }`) and the `GwHelperApi` type.
- **`src/main/`**: everything that touches the network, disk or API keys. `index.ts` is the composition root: it builds
  every repository and service with factory functions (`createXService({...deps})`, `createFileXRepository(...)`),
  wires them into `register*Handlers`, and lists each service's `clear(accountId)` in the account service's
  `onRemoved` hook.
- **`src/preload/index.ts`**: maps `GwHelperApi` 1:1 onto `ipcRenderer.invoke(IPC_CHANNELS.x, input)` and exposes it as
  `window.gwHelper`.
- **`src/renderer/src/`**: React UI. Routing is in-app state, not a router library (`navigation/routes.ts`,
  `components/shell/app-shell.tsx`); the sidebar is data-driven from `navigation/nav-config.ts`.

### Adding an IPC-backed feature

The path touches every layer, in this order:

1. Types/schemas in `src/shared/<feature>.ts`; channel name and `GwHelperApi` method in `src/shared/ipc.ts`.
2. GW2 endpoint in `src/main/gw2/gw2-client.ts` with its Zod schema in `gw2-schemas.ts`. Account endpoints read by
   several features should also go through `withAccountResponseCache` (`gw2/account-response-cache.ts`).
3. Service in `src/main/<feature>/` taking its dependencies as an object (client, `getApiKey`, `now`, repositories) so
   tests inject fakes. Per-account data is cached with `createTtlCache` (`main/cache/ttl-cache.ts`, with `notAfter` to
   expire at daily/weekly reset); app-lifetime public data with `loadOnce`. Reads accept `{ force }` to bypass the cache.
4. Handler in `src/main/ipc/register-<feature>-handlers.ts` using `createHandlerRegistrar`. Every handler parses its
   `input: unknown` with Zod (`ipc/input-schemas.ts` has `accountIdInputSchema` / `accountReadInputSchema`), and
   writes call `assertAccountExists` first so per-account files never gain orphaned entries.
5. Wire it in `src/main/index.ts` (including `clear` in `onRemoved` and any repository's account removal), expose it in
   `src/preload/index.ts`, then consume it in the renderer.

### Error handling across the IPC boundary

`toIpcResult` (`main/ipc/to-ipc-result.ts`) catches everything and maps known error classes (`AccountError`,
`Gw2ApiError`, `WikiContentError`, …) to user-facing messages; anything else becomes a generic message. Upstream error
text (GW2 API, wiki, dps.report) is never shown verbatim. A new error type whose message should reach the user must be
added there. Logging records only the operation name and error, never handler arguments (they may hold a key).

### Security invariants

- API keys never leave the main process. Handlers take an `accountId` and look up the key in main; the renderer only
  sees `AccountSummary`. Keys are encrypted with `safeStorage`; if unavailable, saving is refused.
- `createHandlerRegistrar` rejects IPC from any sender that is not the app's own renderer (`ipc/trusted-sender.ts`).
- Renderer is sandboxed with a strict CSP and no external hosts: fonts and Lucide icons are bundled. External links go
  through an allowlist in `main/index.ts` and open in the system browser.
- The wiki panel (`main/wiki/wiki-panel.ts`) is a separate `WebContentsView` with its own session and no preload.
  Wiki HTML rendered inside the app is sanitized with DOMPurify (`renderer/src/lib/wiki-html.ts`).

### Persistence

Every on-disk file under `<userData>` goes through `createJsonFileStore` (`main/storage/json-file-store.ts`):
Zod-validated on read, serialized writes via `exclusive`, atomic temp-file + rename, `0600`, and a corrupt file is
quarantined (`.corrupt-<ts>`) rather than crashing. Per-account stores must delete the account's entry on removal.

### Renderer data flow

- Per-account data: `useAccountResource(accountId, isEnabled, fetcher)` (`lib/use-account-resource.ts`) loads only
  while enabled (hidden widgets cost no API calls), polls every 5 minutes, and drops stale answers after an account
  switch. App-wide data: `useIpcResource`. Both `unwrap` the `IpcResult`. Fetchers must be module-level stable functions.
- `sync/sync-context.tsx` holds the legendary tracker's per-account snapshot, tracker state, prices and history.
- Styling: plain CSS, one stylesheet per area in `styles/`, colours only from `styles/tokens.css`. Violet = progress
  and actions, gold = materials, teal = done, red only for "Remove account".

### Legendary goals are data

Legendary armor sets (`shared/legendary/sets/`), trinkets (`trinkets/`) and mounts (`mounts/`) are declarative
`LegendaryGoal` definitions (phases, steps with `Check`s, materials). `shared/legendary/evaluate.ts` scores them against
a `ProgressSnapshot` built by `main/legendary/progress-service.ts`; `derived/` computes next steps, shopping lists and
piece slots; `eta/` is the time-remaining calculator. Adding a goal means adding a definition and listing it in the
folder's `index.ts`. It then appears in the sidebar, Home and its own goal page. GW2 IDs live in `gw2-ids.ts` /
`trinket-ids.ts` / `mount-ids.ts` and were verified against the live API.

### Tests

Services are tested with injected fakes; `src/main/test-fixtures.ts` provides `buildGw2Account`, `buildStoredAccount`,
`fakeCipher` and a fake API key. Handler tests mock `electron` so `ipcMain.handle` stores handlers in a map, then call
them directly (see `register-wallet-handlers.test.ts`).

## Refactor rules
- Apply DRY, but only extract when logic is duplicated 3+ times or is clearly identical in intent (rule of three).
- No behaviour changes. Public APIs, props, events and component names stay the same unless agreed.
- Run `npm test` and `npm run typecheck` after every refactor step; stop if anything fails.
- Shared UI goes in `src/renderer/src/components/ui/`, shared renderer logic in `src/renderer/src/lib/`, and logic used
  by more than one process in `src/shared/`.
- One duplication cluster per commit.
