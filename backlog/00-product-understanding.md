# GW Helper: product understanding

_Written 2026-12-19 from a read of `README.md`, `CLAUDE.md`, `DRY_AUDIT.md`, `src/renderer/src/navigation/`, the
feature folders in `src/main/` and `src/shared/`, and the renderer pages. Focus: features and improvements._

## Purpose

GW Helper is a desktop companion (Electron, macOS + Windows) for Guild Wars 2. It reads a player's account through a
**full-access** GW2 API key and answers two questions in one place:

1. **"What should I do next for my long-term goals?"**: legendary armor, trinkets and mounts are modelled as data
   (`src/shared/legendary/`), scored against a live progress snapshot, with a "Do this next" card, a shopping list and
   a time-remaining (ETA) calculator.
2. **"What is left today / this week?"**: Home shows Wizard's Vault objectives, daily fractals, weekly raid clears,
   Pact Supply agents, Provisioner tokens and tracked achievements, plus reset countdowns and world boss timers.

Around those two cores sit account browsers (wallet, bank, materials, characters, minis, mastery points, Legendary
Armory, achievements), a play-session tracker, an item search (⌘K) and third-party integrations.

## Personas

| Persona | Mock example | Goals | Most-used screens |
|---|---|---|---|
| **Legendary crafter** | `example-account.1234`, 1–2 sets done, working on trinkets | Finish a legendary as fast as possible; know what to farm/buy | Goal pages, shopping list, ETA calculator, Materials, Legendary Armory |
| **Raider / fractal player** | `example-raider.5678` | Weekly clears, Legendary Insights, kill proofs, DPS logs | Home (raids, fractals), killproof.me, Combat logs, Envoy goal |
| **Multi-account player** | 3 saved accounts (`example-main.1111`, `example-alt.2222`, …) | Do dailies/weeklies on every account with least effort | Settings › Accounts, Home per account, item search |
| **Casual / returning player** | `example-casual.9012` | Understand what's worth doing today; don't miss bosses or easy rewards | Home, World bosses, Wizard's Vault, Achievements |
| **Gold-minded player** (trader / farmer) | `example-farmer.3456` | Know gold/hour, sell junk, manage TP orders | Play sessions, Wallet, Bank, Materials, (unrouted) Inventory cleanup |

## Screens and journeys (as built)

| Area | Screen / feature | Evidence |
|---|---|---|
| Daily/weekly | Home widgets: WV daily/weekly/special, daily fractals, weekly raids, Pact agents (manual checklist), Provisioner tokens, tracked achievements; customize per account | `pages/home-page.tsx`, `shared/dashboard.ts`, `shared/dashboard-checklists.ts` |
| Daily/weekly | World bosses timeline (122 metas from the wiki widget data) + "Next boss" in the top bar; reset timers | `pages/event-timers-page.tsx`, `shared/event-timers/event-metas.ts`, `components/shell/next-world-boss.tsx`, `reset-timers.tsx` |
| Goals | Legendary armor (Obsidian, Perfected Envoy), 9 trinkets, 1 mount (Siege Turtle), Dragon Response Missions, Achievements (catalog, tracking, notes) | `shared/legendary/sets|trinkets|mounts/index.ts`, `pages/dragon-response-missions-page.tsx`, `pages/achievements-page.tsx` |
| Account | Wallet, Play sessions (wallet + item deltas), Materials, Legendary Armory, Mastery points, Bank, Miniatures (with gem/gold cost), Characters (equipment, build, inventory, story, manual map completion) | `pages/*`, `shared/wallet-session.ts`, `shared/item-session.ts` |
| Cross-cutting | ⌘K search (items owned, achievements, wiki), wiki side panel, notes, auto-updates | `components/search/`, `main/wiki/wiki-panel.ts` |
| Third-party | killproof.me profile; arcdps detection/settings, local log list, dps.report upload (auto/anonymous) and encounter summary | `main/killproof/`, `main/arcdps/`, `main/combat-logs/` |

### Core journeys

1. **Sign in** → paste full-access key → account verified (`/v2/tokeninfo` + `/v2/account`) → remembered for next launch.
2. **Plan a legendary** → open goal → see piece slots, next step, phases, shopping list, ETA → mark manual steps.
3. **Daily routine** → Home → check WV / fractals / raids / checklists → World bosses for the next meta.
4. **Find an item** → ⌘K → see counts per location → open wiki.
5. **Farm session** → start a play session → stop → see currency and item deltas.
6. **Raid night** → arcdps logs auto-upload → open summary → check killproof.me.

## Integrations

| Integration | Used for | Notes |
|---|---|---|
| GW2 API v2 | ~35 endpoints (account, characters, achievements, raids, WV, commerce prices, items, skins, …) | `main/gw2/gw2-client.ts`. **Unused** but available to full-access keys: `account/worldbosses`, `account/mapchests`, `account/dailycrafting`, `account/dungeons`, `account/wizardsvault/listings`, `commerce/transactions`, `commerce/delivery`, `account/homestead/*`, `account/home/*`, unlock lists (`account/dyes`, `gliders`, `mounts/skins`, `novelties`, `outfits`, …), `account/wvw`, `pvp/*`. |
| GW2 wiki | Articles (parsed), semantic ask, side panel | `main/wiki/` |
| dps.report | Log upload + JSON summary | `main/combat-logs/dps-report-client.ts` |
| killproof.me | LI / kill-proof profile | `main/killproof/killproof-service.ts` |
| arcdps (local) | Install detection, log folder watching | `main/arcdps/`, `main/combat-logs/log-watcher.ts` |
| GitHub releases | Updates | `main/updates/` |

Architectural constraints that shape every story (from `CLAUDE.md`): keys never leave main; renderer has a strict CSP
with no external hosts; every disk file goes through `createJsonFileStore`; per-account data must be deleted on
account removal; upstream error text is never shown verbatim.

## Key observations from the assessment

- **Built but unreachable:** `pages/inventory-cleanup-page.tsx` and its whole backend (`main/inventory/inventory-cleanup-service.ts`,
  `inventory:cleanup` IPC, preload `getCleanupPlan`) exist, but there is no route in `navigation/routes.ts`, no case in
  `components/shell/app-shell.tsx` and no sidebar entry → story 001.
- **Offline launch forgets the account:** `session/session-context.tsx` clears the remembered account on *any* login
  failure, and `main/accounts/account-service.ts` always re-verifies online → story 002.
- **Account switching takes 3 clicks via Settings** (`components/shell/account-card.tsx` links to Settings; "Switch to"
  lives in `components/settings/account-settings-card.tsx`) and there is no all-accounts view → stories 003, 011, 012.
- **No notifications anywhere** (no `Notification` usage in `src/main` or `src/renderer`) although World bosses is a
  core daily screen → story 004.
- **Dailies are partially manual or missing:** world boss / map meta chest and daily-crafting completion exist in the API
  but aren't read → stories 005, 006, 021.
- **Economy features stop at prices:** play sessions have no item valuation; no TP orders/delivery box → stories 008, 009.
- **Goal coverage:** armor (2 PvE sets), trinkets (9), mount (1). No legendary weapons, back items or competitive armor
  even though the Legendary Armory page already groups them → stories 013–016.
- **Docs drift:** `README.md` does not document World bosses, Play sessions, Miniatures, killproof.me, Combat logs,
  Dragon Response Missions, trinkets/mounts or Pact agents, although `CLAUDE.md` says it documents every screen. Every
  story below includes "README updated" in its definition of done.
- `DRY_AUDIT.md` bugs B1–B3 (unmapped `KillproofError`/`WikiAskError`, plain `Error` → generic message) degrade
  feature error states; noted as a dependency where relevant, not as separate stories.
