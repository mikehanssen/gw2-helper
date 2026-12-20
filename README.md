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
npm run recipes:generate   # refresh the Mystic Forge + merchant recipe data from the wiki (~4 min)
```

> If Electron fails with `Cannot read properties of undefined (reading 'whenReady')`, your shell has
> `ELECTRON_RUN_AS_NODE=1` set (common inside Electron-based IDEs/terminals). Run with
> `env -u ELECTRON_RUN_AS_NODE npm run dev`.

## Releases

Pushing a version tag builds the macOS and Windows apps on GitHub Actions and publishes them as a GitHub release
(`.github/workflows/release.yml`):

```bash
git tag v0.2.0          # or v0.2.0-beta.1 for a pre-release
git push origin v0.2.0
```

1. **Verify:** checks the tag format, then runs `npm run typecheck` and `npm test`. A failure stops the release.
2. **Build:** macOS (`.dmg` + `.zip`, Apple Silicon and Intel) and Windows (`.exe` installer, x64) in parallel. The app
   version is set from the tag, so the tag is the single source of truth.
3. **Publish:** creates the release for the tag with generated notes and attaches the installers. Tags with a suffix
   (`-beta.1`) become pre-releases.

Besides the installers, each release carries the update metadata (`latest.yml` / `beta.yml` with the `.blockmap` for
Windows, `latest-mac.yml` for macOS). electron-builder generates it from `publish` in `electron-builder.yml` but never
uploads anything itself (`--publish never`); the workflow attaches it. Releases without `latest.yml` (before 0.2.0) are
invisible to the Windows updater, so those users update once by hand.

Package locally with `npm run dist:mac` or `npm run dist:win` (output in `release/`; packaging config in
`electron-builder.yml`).

The app icon lives in `build/`: `icon.svg` is the source, and `icon.png` / `icon.icns` / `icon.ico` are generated from it
with `./scripts/generate-icons.sh` (macOS, needs `brew install librsvg`). Commit the regenerated files, since the
release builds use them as-is.

**The builds are not code-signed yet.** macOS users must right-click › Open the first time (or allow it under System
Settings › Privacy & Security); Windows SmartScreen shows "More info › Run anyway". To sign later, add an Apple Developer
ID (`CSC_LINK`, `CSC_KEY_PASSWORD`, plus notarization credentials) and a Windows certificate as repository secrets,
remove `identity: null` from `electron-builder.yml`, and drop `CSC_IDENTITY_AUTO_DISCOVERY` from the workflow.

## Updates

The app checks the public GitHub releases at launch, every 6 hours, and from **Settings › Updates › Check for
updates**. Development builds never check.

- **Windows:** `electron-updater` downloads the new version in the background. A **Restart to update** button appears
  in the top bar; otherwise the update installs when you quit.
- **macOS:** unsigned apps cannot update themselves (Squirrel.Mac rejects them), so the app asks the GitHub API for the
  newest release and **Download** opens the `.dmg` for your Mac (Apple Silicon or Intel) in the browser. Once the app
  is code-signed, macOS can switch to `electron-updater` (`latest-mac.yml` is already published).
- **Include beta versions** (Settings › Updates, off by default) also offers pre-releases such as `v1.2.0-beta.1`.
  Saved in `<userData>/app-settings.json` (`0600`). Turning it off never downgrades a beta to an older stable version.
- Only URLs under `https://github.com/mikehanssen/gw2-helper/releases/` are opened. The repository is set in
  `src/shared/updates.ts` and `electron-builder.yml`. Change both if it is renamed; released versions keep checking
  the old name.

## Signing in

1. Create an API key with **all permissions** at <https://account.arena.net/applications>.
2. Paste it into the login screen. The app checks `/v2/tokeninfo` for full access and reads `/v2/account`.
3. Saved accounts appear on the login screen; each login re-verifies the key with the GW2 API.

Adding a key for an account that is already saved replaces (rotates) its stored key.

**Switching accounts:** click the account card at the bottom of the sidebar for a menu of every saved account, plus
"Manage accounts…" and "Add account…" (Settings › Accounts). Arrow keys, Home/End, Enter and Escape work in the menu.
Switching keeps the page you are on; a character page goes back to the character list, since the other account has
different characters. If the key can't be verified, you stay on the current account and the menu shows why.

**Offline:** if the GW2 API can't be reached (no network, timeout or a 5xx outage) and the account was verified on
this machine before, the app opens it offline instead of signing out. A banner says so, with **Retry**, and the app
retries by itself every 5 minutes; reconnecting reloads every visible screen. A rejected key (401/403 or missing
permissions) still returns to the login screen, with the reason, and forgets the remembered account. Offline, screens
with saved data keep working: the achievement catalog, item search (the last saved inventory index, whatever its age),
notes, tracker settings and combat logs. Other screens say they aren't available offline. Accounts never verified on
this machine can't be opened offline.

## Architecture

```
src/
  shared/     Zod schemas + IPC contract shared by all processes
    legendary/  Legendary armor seed data (verified GW2 IDs), check evaluator
    crafting/   Recipe trees, craft-or-buy decisions, shopping list and steps; generated custom recipe data
  main/       Electron main process
    gw2/        GW2 API client and key/permission validation
    accounts/   Repository (JSON file), service, OS-keychain cipher
    legendary/  Progress snapshot service, tracker state repository
    wizards-vault/ Wizard's Vault service (cached daily/weekly/special objectives)
    dashboard/  Per-account dashboard widget preferences repository
    fractals/   Daily fractals service (today's list + account completion)
    legendary-armory/ Legendary Armory service (every armory item + the account's unlocked counts)
    raids/      Weekly raids service (wing definitions + this week's clears)
    event-loot/ World bosses and meta chests looted today
    event-reminders/ Reminder settings repository and the main-process scheduler
    prices/     Trading Post prices per item, and item values for play sessions
    trading-post/ Delivery box, open orders and filled trades (play sessions)
    recipes/    Craft detection for play sessions (recipe lookups cached for the app's lifetime)
    crafting/   Crafting calculator: recipe catalog (official + generated), item search, calculation service
    wallet/     Wallet overview, play sessions and the background snapshot scheduler
    updates/    Update service: electron-updater on Windows, GitHub release check on macOS; app settings repository
    storage/    Serialized, atomic JSON file store shared by the repositories
    ipc/        IPC handlers, all returning { success, data, error }
  preload/    Exposes a typed `window.gwHelper` API via contextBridge
  renderer/   React UI
    navigation/ Typed in-app routes + the data-driven sidebar config (nav-config.ts)
    sync/       Per-account sync store: snapshot, tracker state, prices, history, derived goal data
    components/ shell/ (sidebar, top bar), ui/ (primitives), goal/, home/, dashboard/, settings/, account/
    pages/      Home, goal detail, settings, login
    styles/     tokens.css (design tokens) + one stylesheet per area
```

### Security

- API keys never leave the main process. The renderer only ever receives `AccountSummary` objects.
- Keys are encrypted with Electron `safeStorage` (macOS Keychain / Windows DPAPI / libsecret). If secure
  storage is unavailable the app refuses to save keys rather than storing them in plain text.
- Account store: `<userData>/accounts.json`, written atomically with `0600` permissions.
- Renderer runs with `contextIsolation`, `sandbox`, no Node integration, a strict CSP, and navigation /
  `window.open` blocked (except an allowlist of GW2 sites, including the Useful links sites, opened in the system
  browser).
- The wiki panel never shares a session, preload or IPC with the app; the renderer can only ask the main process to
  open a validated wiki URL and tell it where to draw the panel.

## Screens

- **Home:** Wizard's Vault progress, daily fractals, weekly raids and tracked achievements. **Customize** shows or hides each section. The choice is saved per
  account in `<userData>/dashboard-preferences.json` (`0600`) and deleted with the account.
- **Wizard's Vault** (on Home): Daily, Weekly and Special objectives from `/v2/account/wizardsvault/*`, with progress,
  Astral Acclaim earned vs available, the daily/weekly meta reward and reset countdowns. Cached for 5 minutes
  (**Refresh** forces a reload). Hidden cards are not fetched.
- **Daily fractals** (on Home): today's Tier 1–4 dailies per fractal and the Recommended scales, read from the public
  "Daily Fractals" achievement category (`/v2/achievements/categories/88`). Completion comes from
  `/v2/account/achievements` for just those IDs. The day's list is cached until daily reset; progress for 5 minutes.
- **Weekly raids** (on Home): every raid wing (W1, W2, …) with its bosses and checkpoints from the public `/v2/raids`,
  marked cleared from `/v2/account/raids` (needs the `progression` permission). Only bosses count towards the weekly
  total. Definitions are cached for 24 hours; clears for 5 minutes and never past weekly reset (Monday 07:30 UTC).
- **World bosses today** (on Home): every world boss and Hero's Choice meta chest the timer knows, marked teal once
  looted since daily reset, with looted / total per kind. Same data and cache as the World bosses page.
- **Achievements** (sidebar › Goals › Achievements): every achievement group and category from
  `/v2/achievements/groups` and `/v2/achievements/categories`, with per-category completed / AP counts. Account totals
  split AP into Permanent and Daily & Monthly (from `/v2/account`, capped at 15,000). Each achievement shows its
  requirement, lore, rewards, AP, tiers and expandable objectives (item, skin and mini names are looked up when the
  row is opened). Search covers all categories. All ~7,000 definitions are downloaded once and cached in
  `<userData>/achievement-catalog.json` for 24 hours; if a refresh fails, the cached copy is shown. Progress comes
  from `/v2/account/achievements` and is cached for 5 minutes (**Refresh** forces a reload).
  **Almost done** (top of the category list) lists started but unfinished achievements across all categories, closest
  to completion first (ties: fewest steps left), up to 100. Filter by "Gives AP", "Has item reward", group, or hide
  repeatable and daily achievements. Each row shows progress, the next tier's AP and the tracking star. Achievements
  whose API progress has no target are left out.
- **Tracked achievements:** the star on any achievement tracks it (up to 50). Tracked achievements appear on Home
  with progress and the next tier, and under Achievements in the sidebar. Saved per account in
  `<userData>/tracked-achievements.json` (`0600`) and deleted with the account.
- **Goal pages** (sidebar › Legendary armor › Obsidian / Perfected Envoy): weight switch, piece-slot status, a "Do this
  next" card, collapsible phases (collections as chips with per-item instructions), time remaining, and a shopping
  list (Missing / All / Both sets, optional Trading Post pricing).
  Opening a collection chip shows its wiki article inline: the page's parser output from the wiki's `api.php`
  (fetched by the main process, cached for an hour), sanitized with DOMPurify and without navboxes (`.nav`),
  equipment templates (`.equip`), edit links or hidden popups. Wiki links inside it open in the wiki panel.
- **Notes:** every legendary step, collection item and achievement has an "Add note" link for your own free-text notes
  (up to 5,000 characters). Collection chips with a note show a note marker. Saved per account in
  `<userData>/notes.json` (`0600`) and deleted with the account.
- **Settings › Accounts:** saved accounts with sync, permissions and key storage; add or remove accounts.
- **Wallet** (sidebar › Account › Wallet): every currency from `/v2/currencies` with your balance from
  `/v2/account/wallet`. Coin, Karma, Gems, Laurels and Spirit Shards are highlighted at the top. Filter by name or
  description, show owned or all, and sort by game order, name or amount. Balances are cached for 5 minutes
  (**Refresh** forces a reload); currency definitions for 24 hours. Currency names open on the wiki panel.
- **Legendary Armory** (sidebar › Account › Legendary Armory): every item from the public `/v2/legendaryarmory` list
  with your unlocked count from `/v2/account/legendaryarmory` (e.g. `1 / 2` for one of two rings). Grouped into heavy,
  medium and light armor (helm to boots), weapons, back items, trinkets, runes, sigils and relics using item types from
  `/v2/items`. Filter by name and show all, unlocked or missing items. Teal counts are at max, violet partially
  unlocked, grey locked. The item list is fetched once per launch; your counts on every open (**Refresh** reloads).
  Item names open on the wiki panel.
- **Bank** (sidebar › Account › Bank): `/v2/account/bank` split into its 30-slot tabs, including empty slots. Switch
  to **All items** to see every distinct item with its total count across tabs and which tabs hold it. Filter by
  name. The bank is fetched fresh each time the page opens (or on **Refresh**); item names and icons come from the
  shared item details cache. Item tiles open on the wiki panel.
- **Crafting calculator** (sidebar › Account › Crafting calculator): pick one or more items (search covers every item
  a recipe makes) and an amount to see the cost breakdown, a recipe tree (craft, buy or ignore each part; expand all,
  best path, craft all, buy all), used owned materials, a shopping list, required disciplines and recipe sheets, and
  numbered crafting steps. Options: buy-order or instant-buy prices, use own materials, daily cooldowns (craft or buy
  the tradable items made from them), Mystic Forge promotions and reduce the amount by copies already owned. Each item
  is crafted when that is cheaper than buying; with several recipes the cheapest crafting or Mystic Forge recipe wins
  and merchants only fill in for items nothing else makes. Merchant currencies are shown separately, valued at
  gw2efficiency's decision prices and compared with your wallet (`/v2/account/wallet`): a warning lists every currency
  you are short of (e.g. Research Notes) and every item that can't be bought and has no known recipe. Recipes: the official `/v2/recipes` list (cached in `<userData>/recipe-catalog.json`
  for 7 days), plus Mystic Forge recipes and merchant offers generated from the wiki into
  `src/shared/crafting/data/custom-recipes.json` (`npm run recipes:generate`). Prices come from the shared 15-minute
  Trading Post cache; owned items from the item search index (equipped gear never counts); unlocked recipes from
  `/v2/account/recipes` and discipline ratings from `/v2/characters`. Items, options, overrides, expanded nodes and
  checked rows are saved per account in `<userData>/crafting-calculator.json` (0600, deleted with the account), and the
  last result stays in memory so reopening the page is instant. **Export to CSV** saves the shopping list or used
  materials.
- **Item worth** (Material storage, Bank and a character's Inventory): every stack shows what it is worth (on icon
  tiles, in the hover text), each category, tab or bag shows its subtotal, and the page shows the total in gold.
  Valued the same way as play sessions (instant sell, sell listing or vendor, after the 15% Trading Post fees;
  account-bound items at vendor value, no-sell items at nothing), and the mode choice is shared with them. Prices come
  from `/v2/commerce/prices` through the same 15-minute cache (`prices:itemValues`, no API key needed). If prices fail
  the items still show, without worth.
- **Item search** (top bar, ⌘K): type any item name (or item ID) to see how many you own and where: material
  storage, bank, shared inventory slots, each character's bags, and equipped gear. The index is cached in memory and in
  `<userData>/inventory-cache.json`; a search reloads it from the API only when it is 15 minutes old or more, and
  **Refresh** forces a reload. Item names and icons come from the public `/v2/items` endpoint (no key) and are cached
  permanently in `<userData>/item-details-cache.json`.
- **World bosses** (sidebar › World bosses): the wiki's event timer for world bosses and map metas in local time.
  Bosses and Hero's Choice chests looted today are checked and dimmed, from `/v2/account/worldbosses` and
  `/v2/account/mapchests` (`progression` permission); IDs are mapped to timer segments in
  `shared/event-timers/event-metas.ts`, checked against `/v2/worldbosses` and `/v2/mapchests`, and events without an
  ID stay timer-only. Cached for 5 minutes and never past daily reset (00:00 UTC). **Hide looted today** (saved in
  this browser profile) hides them on the timeline and in the top bar's "Next boss". If the loot can't be loaded the
  timer still shows, with a note. **Earlier** / **Now** / **Later** stay pinned above the timeline while scrolling.
- **Next boss** (top bar): the next world boss and a countdown. Click it for every world boss spawning in the next
  3 hours, with spawn time, countdown and a copyable waypoint, plus a link to the World bosses page.
- **Event reminders:** the bell on any timer segment asks for a desktop notification before it starts. The scheduler
  runs in the main process every 30 seconds, so reminders fire while the window is minimised or in the background,
  but not when the app is closed. Events the active account already looted today don't ring. Clicking the
  notification opens World bosses and copies the waypoint chat code. Settings › Reminders turns reminders on or off
  (bells are kept) and sets the lead time (1–30 minutes, default 5). Saved app-wide in
  `<userData>/event-reminders.json` (`0600`). On Windows the app sets its AppUserModelID (`com.gwhelper.app`) so
  notifications show.
- **Play sessions** (sidebar › Account › Play sessions, started from the top bar): what you earned and spent between
  start and stop. At the start and then every 5 minutes (in the main process, so also while the window is hidden or
  the session dialog is closed) a snapshot records the wallet, items and the Trading Post: coin and items in the
  delivery box (`/v2/commerce/delivery`), coin held by open buy orders and items listed for sale
  (`/v2/commerce/transactions/current/buys|sells`). Moving items between bags, storage and the Trading Post therefore
  nets to zero. Each snapshot stores only what changed since the one before; past 288 snapshots, older ones are merged
  in pairs so totals stay exact. At stop, trades filled during the session are read from
  `/v2/commerce/transactions/history/buys|sells`, and crafts are found by looking up recipes for gained items whose
  ingredients went down (`/v2/recipes/search?output=` + `/v2/recipes`, at most 40 lookups, cached for the app's
  lifetime; Mystic Forge recipes aren't in the API). Keys without the `tradingpost` scope get sessions without the
  Trading Post; a snapshot that fails is skipped and the next one covers the gap.
  - **Value:** *Earned* = coin income (summed per interval between snapshots, with Trading Post purchases added back)
    plus looted items. *Bought* = coin paid on the Trading Post; bought items count at the price paid, so buying neither
    earns nor loses. A craft counts at the value of its ingredients. *Sold* = owned items sold on the Trading Post,
    *Used up* = items consumed, salvaged or deleted, *Spent* = other coin outflows (vendors, waypoints, listing fees).
    *Net* = earned − spent − sold − used up. Gold per hour uses Earned. Items are valued with instant sell (highest buy
    order) or sell listing (lowest listing), both after the 15% Trading Post fees, or vendor value; account-bound and
    bind-on-use items count at vendor value, no-sell items at nothing. The choice is remembered.
  - **Over time:** a chart of Earned, Spent & used and Net at every snapshot, and a list of all snapshots (coin in
    wallet, delivery box and buy orders, the change since the previous snapshot, running totals, and every item and
    currency that changed).
  - Prices (`/v2/commerce/prices`, cached 15 minutes, shared with inventory cleanup) and vendor values are saved with
    the session when it stops, so old sessions keep their value; the live view uses current prices. If prices fail
    the session is stored without them and shows coin only. "Use as my gold per hour" copies a session's earned rate
    into the legendary time-remaining calculator.
  - **Export and import** (Settings › Play sessions): exports every account's stored sessions as JSON (every stored
    field, grouped by GW2 account GUID; `format: gw-helper-play-sessions`, `version: 1`) or CSV (one row per session
    with the account name and the breakdown in copper, valued with the current choice; cells that start like a formula
    are prefixed with `'`). Import takes a JSON export (at most 50 MB, validated before anything is written), chosen
    and read in the main process. Sessions are merged by ID: session IDs are random UUIDs, so they're unique across
    devices, a session already present is kept as is, and importing the same file twice adds nothing. Each account
    keeps its newest 50; accounts in the file that aren't added on this device are skipped and named in the result.
    A running session is never exported or replaced.
  - Stored per account in `<userData>/wallet-sessions.json` (last 50) and deleted with the account. Sessions saved
    before snapshots existed still open; their value is computed from start and end only.
- **Wiki panel:** every "Open on wiki" link opens the page in a resizable panel on the right of the window (drag its
  edge; back/forward, open in browser, close). It is an isolated Electron `WebContentsView` with its own session and no
  preload, locked to `https://wiki.guildwars2.com`; links to other https sites open in your browser, everything else is
  blocked. Pages use the full window width.
- **Useful links** (sidebar › Third-party › Useful links): community sites (gw2efficiency, MetaForge inventory cleanup,
  Blish HUD, Fast Farming Community, Snow Crows, Hardstuck, MetaBattle), opened in your browser. The list lives in
  `src/shared/useful-links.ts`, and its origins are added to the external-link allowlist automatically.

Design rules: violet for progress and actions, gold for materials, teal for done, and red only for "Remove account".
Colours come from `styles/tokens.css`; fonts (Inter, Space Grotesk) and icons (Lucide) are bundled, so the CSP needs no
external hosts.

## Legendary armor tracker

- Steps are resolved against the GW2 API (materials, bank, shared inventory, character bags and equipment, wallet,
  achievements, masteries, recipes, crafting levels, Legendary Armory). Each endpoint syncs independently; one failing
  endpoint marks only its sections as not synced. Partial syncs are neither cached nor kept as history. Steps the API cannot see (expansion ownership, map completion,
  gift recipes, skin unlocks) have a **Mark done** button.
- Crafted gifts count toward the materials they consumed, and targets shrink as pieces land in the Legendary Armory.
- Progress is fetched in the main process and cached for 5 minutes per account (the GW2 API caches about as long);
  **Sync** bypasses the cache.
- Manual completions and weight choices are stored per account in `<userData>/legendary-tracker.json` (`0600`) and are
  deleted when the account is removed.
- Shared materials (clovers, shards, T6, …) are allocated to the priority set first (Perfected Envoy by default,
  changeable in the calculator settings), so the same stock is never counted for both sets.
- GW2 IDs live in `src/shared/legendary/gw2-ids.ts`. They were verified against the live API; re-verify them there if
  ArenaNet changes an item.

### Time-remaining calculator

Each tab estimates how long the set still takes. Calendar time is the **maximum** of the hard gates and your playtime,
not their sum, because farming happens during the weeks you wait for resets.

- **Hard gates:** Legendary Insights (78/week since the February 2026 raid update), Provisioner Tokens (weekly vendor
  limits) and Envoy Armor I raid drops (one full clear). Dates are counted in weekly resets (Monday 07:30 UTC).
- **Farming:** map currencies, HoT materials, Obsidian/Spirit Shards, Rift Essences, mastery XP and collection items.
- **Gold:** ecto and T6 materials at live instant-buy Trading Post prices (public `/v2/commerce/prices`, sent without
  the API key); Mystic Clovers by expected Mystic Forge attempts (~31% success). Gold becomes playtime via your
  gold per hour.
- **Optimistic vs realistic:** optimistic uses caps and defaults; realistic uses your gains over the last 28 days once
  at least 7 days of history exist. One trimmed snapshot per account per day is kept in
  `<userData>/progress-history.json` (60 days, deleted with the account).
- Default farm rates and the clover odds are estimates. Set your own rates, play hours and gold per hour under
  **Calculator settings**.

## Adding a feature

1. Create a page component in `src/renderer/src/pages/` and add its route to `navigation/routes.ts` and
   `components/shell/app-shell.tsx`.
2. Add one entry to `src/renderer/src/navigation/nav-config.ts` (or flip an existing "Soon" entry to `ready`).
3. A new legendary goal is data only: add a `LegendarySet` in `src/shared/legendary/sets/` (phases, materials with
   group/source, piece recipe) and list it in `sets/index.ts`; it appears in the sidebar, Home and its own goal page.
4. If it needs GW2 data, add a client method in `src/main/gw2/gw2-client.ts`, a channel in
   `src/shared/ipc.ts`, a handler in `src/main/ipc/`, and expose it in `src/preload/index.ts`.
   The handler looks up the active account's key in the main process — never send the key to the renderer.
