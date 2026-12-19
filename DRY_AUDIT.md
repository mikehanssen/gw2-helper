# DRY Audit: GW Helper

**Date:** 2026-12-19
**Branch:** `refactor/dry-pass`
**Scope:** `src/main`, `src/preload`, `src/shared` and `src/renderer/src`. That is about 355 non-test source files and about 39k lines. Test files are covered only in the [low-priority section](#test-fixture-duplication-low-priority).

**Method:**
- Three read-only scans ran in parallel: main + preload, shared, and renderer (TSX + CSS).
- Each scan read the cited files and checked line ranges against them.
- Key claims were then spot-checked by hand.
- Line numbers are from commit `6d104e7`.

**Rules applied (from CLAUDE.md):**
- **Rule of three.** Extract only at 3+ copies, or when the copies are clearly identical in intent. Clusters with only 2 copies are marked **(2× – below rule of three)**.
- **No behaviour changes.** Items that would change behaviour are marked **⚠ behaviour change**.
- **One cluster per commit.** Run `npm test` and `npm run typecheck` after each one.

**Legend:**
- **Similarity:** **identical** means a copy-paste. **near-identical** means the same code with small parameter differences. **same intent** means the same job done with different code.
- **Risk** is about behaviour or visual regressions. Components have no tests; only `.test.ts` files run, in the node environment.
- **Blast radius** is the number of files touched and which tests are affected.

---

## Progress

Gate for each item: `npm test` and `npm run typecheck` exit 0. There is no lint script; CLAUDE.md says no linter is configured, so lint was dropped from the gate by agreement. Baseline: 117 test files, 912 tests passing. Each hash is the commit that implemented the item; it is recorded in the following commit.

- [ ] SKIPPED B1: maps `KillproofError`, so users would see a different message (behaviour change)
- [ ] SKIPPED B2: maps `WikiAskError`, so users would see a different message (behaviour change)
- [ ] SKIPPED B3: changes which message users see (behaviour change)
- [ ] SKIPPED B4: changes the HTTP User-Agent sent to the wiki (behaviour change)
- [ ] SKIPPED B5: changes generated wiki paths for any future three-word name (behaviour change; harmless today)
- [x] DONE B6 (bc93910)
- [x] DONE 1 (8da77de)
- [x] DONE 2 (5a4c3e9)
- [x] DONE 3 (1f19808)
- [x] DONE 4 (0ebe877)
- [ ] SKIPPED 5: renderer markup refactor; only node-env `.test.ts` tests exist, so identical DOM output can't be verified without a manual visual check
- [ ] SKIPPED 6: moving rules into shared classes changes the cascade order across stylesheets; can't be verified without a manual visual check
- [x] DONE 7 (a49ef34)
- [x] DONE 8 (ff4d88d)
- [x] DONE 9 (3da9974): renderer STATUS_OPTIONS and SegmentedOption type not done
- [x] DONE 10 (17e27e4, 9b37543): T6 families and the shared material registry, pinned by snapshots of the goal definitions and the ETA catalog; goal-specific headers, the catalog label lookup and mapCurrencyMaterial (2 copies) not done
- [x] DONE 11 (68efbe8): achievementCheck (30 sites) and craftPhase (7 trinkets), pinned by a new definitions snapshot test; collectionStep and giftPart not done
- [ ] SKIPPED 12: any version that checks `instanceof UserFacingError` makes the killproof and wiki-ask messages visible (behaviour change)
- [x] DONE 13 (1f90ccc): fetchJson/fetchResponse for both wiki clients and killproof; dps.report, gw2-client and the release checker keep their own fetch code because their error handling differs
- [ ] SKIPPED 14: renderer hooks have no tests (node env only) and differ in race handling; can't be verified without a manual check
- [ ] SKIPPED 15: visual components (font sizes, heading levels, spacing differ per use); can't be verified without a manual visual check
- [x] DONE 16 (221fd4c): createTtlValue for the 10 single-value caches; createInFlight, shouldCache, createAccountCache and the shared dependency types not done
- [x] DONE 17 (11478e1): onRemoved loops and broadcast reuse only; dataFile, accountDeps and findAccountOrThrow not done
- [x] DONE 18 (d116099): subscribe helper only; the invoke lambdas are already one line each and a generic invoke helper would need an `any` return
- [x] DONE 19 (cc7c842, 8c9a659): serial queue, chunk and emptyOn404 only; the renderer utilities and the smaller shared helpers in the table are not done
- [x] DONE 20 (00c61d8): giftOfResearch, COPPER_PER_GOLD, runestone, weeklyCap, goal-order test; armor-set key and widget-id typing not done
- [ ] SKIPPED D1: changes IPC channel strings and touches the preload sandbox (public API change, high risk)
- [ ] SKIPPED D2: merging the files moves 9 test files and rewrites them, which the no-test-churn constraint forbids
- [ ] SKIPPED D3: changes search matching results (behaviour change)
- [ ] SKIPPED D4: renames a public type (public API rename)
- [ ] SKIPPED D5: each caller orders its list differently, so a shared helper would change behaviour or need per-caller flags that remove the benefit
- [x] DONE Test-fixture duplication (4d04cf3, 1ba2dd8, 1e99d09): shared electron IPC mock, achievement builders and temp-directory helpers, with the same 932 tests; the legendary buildContext factory and the repository contract suite not done

Second pass stopped at the 40-turn budget on 2026-12-19. Items 10, 13 and the test-fixture item were not started; none was judged unsafe. Items 5, 6, 14 and 15 could be done with a manual visual check in `npm run dev` after each change.

Third pass (2026-12-19) finished items 10, 13 and the test-fixture item. No unchecked items remain: every line is DONE (some partly, as noted) or SKIPPED with its reason.

---

## 0. Bugs found during the audit (fix separately, not as refactors)

| # | Issue | Location | Effect |
|---|---|---|---|
| B1 | `KillproofError` is not mapped in `toUserMessage` | `src/main/ipc/to-ipc-result.ts:18-36`; class at `src/main/killproof/killproof-service.ts:35-40` | Hand-written messages such as "Could not reach killproof.me…" are replaced by "Something went wrong." |
| B2 | `WikiAskError` is not mapped | `src/main/wiki/semantic-ask.ts:11-16` | Same as B1 |
| B3 | Plain `Error` thrown where a mapped error type is expected | `src/main/index.ts:340` (`'Account not found.'`); `src/main/wallet/wallet-session-service.ts:90`, `:101` (`NO_SESSION_MESSAGE`) | The user sees the generic message instead of the intended one |
| B4 | Wiki semantic-ask always sends the unversioned User-Agent | `src/main/wiki/semantic-ask.ts:3,50`; `src/main/index.ts:281-282` never passes the UA | Inconsistent request identity |
| B5 | `name.replace(' ', '_')` replaces only the first space | `src/shared/legendary/sets/obsidian.ts:39` (aurora and vision use `/ /g`) | Harmless today because all names are two words; it is a latent bug |
| B6 | The same CSS rules are declared twice in one file | `src/renderer/src/styles/goal.css:42-45` / `:88-91` and `:47-52` / `:93-95` | Dead or overriding rules |

Fixing B1–B3 changes what users see (**⚠ behaviour change**, intended). [Finding 12](#12-error-classes-share-identical-structure) fixes them structurally.

---

## Ranked summary

The ranking weighs impact (lines removed, invariants enforced, future features made cheaper) against risk.

| # | Finding | Area | Occurrences | Similarity | Risk | Blast radius |
|---|---|---|---|---|---|---|
| **Tier 1: high impact, low risk** |||||||
| 1 | Per-account JSON repositories | main | 5 full + 9 `delete` | identical | Low | 9 src + 1 new; tests unchanged |
| 2 | IPC handler read/write sequences | main | 38 handler bodies | near-identical | Low | ~13 handler files |
| 3 | Time constants and UTC reset math | shared (+renderer) | 5× `MS_PER_DAY`, 3× reset math | identical / same intent | Low | 6 shared, 0–9 importers |
| 4 | TTL, timeout and User-Agent constants | main | 9 + 4 + 5 + 5 + 3 | identical | Low | ~16 files |
| 5 | List-page scaffold | renderer | 10 pages, 21 headers | identical / near-identical | Low–Med | ~19 files |
| 6 | CSS toolbar, grid and widget-card families, plus dead rules | renderer CSS | 9 toolbars, 7+ grids, 3 cards | identical | Low | ~12 CSS + ~10 TSX |
| 7 | Shared Zod schemas and types | shared | 4 + 7 + 13 | identical | Low | ~10 files |
| 8 | Legendary snapshot accessors | shared/legendary | 9 + 4 + 3 + 2 | identical | Low | 7 files |
| 9 | Group filter and unlock-status filter | shared + renderer | 3 + 3 + 2 | near-identical | Low | 5 files |
| **Tier 2: high impact, medium risk (add a snapshot or characterisation test first)** |||||||
| 10 | Legendary material blocks (T6, header registry) | shared/legendary | 16 T6 blocks, list ×4, ~25 headers | identical | Med | ~15 definition files |
| 11 | Legendary step and phase builders | shared/legendary | ~15 collection steps, 30 checks, 4–8 craft phases | near-identical | Med | ~10 definition files |
| 12 | Error classes share identical structure | main | 8 classes | identical | Med (⚠) | 9 files |
| 13 | HTTP fetch, timeout, status check and JSON parse | main | 6 clients | near-identical | Med | 4–6 files |
| 14 | Renderer data hooks (one-shot load, optimistic update, async action) | renderer | 7 + 4 + 3 | same intent | Med | ~12 files |
| 15 | Renderer UI components (tile, refresh, stat, section, widget) | renderer | 2 + 6 + 4 + 7 + 4 | near-identical | Med (visual) | ~25 files |
| 16 | Cache helpers (single value, in-flight, conditional cache) | main | 9 + 4 + 1 | same intent | Low–Med | ~10 files |
| **Tier 3: lower impact or cosmetic** |||||||
| 17 | `index.ts` composition-root repetition | main | 19 + 2 + 15 + 12 | identical | Low | 1 file |
| 18 | Preload invoke and subscribe boilerplate | preload | 64 + 3 | identical | Low | 1 file |
| 19 | Small utilities (storage, `cx`, formatting, chunk, queue, chat link, …) | all | 2–19 each | mixed | Low | 2–10 each |
| 20 | Duplicated GW2 IDs and constants | shared | 2–3 each | identical | Low | 2–4 each |
| **Deferred: high risk or needs agreement** |||||||
| D1 | Generate the IPC contract and preload from one table | shared/preload | 74 channels | same intent | High | ~40 files |
| D2 | Merge the 9 single-handler files | main | 9 | identical | Med | 18 files |
| D3 | Unify search normalization (wallet, minis, achievements) | shared | 3 | same intent | Med (⚠) | 3 + tests |
| D4 | Rename `AccountSummary` in achievements | shared | 2 names | name clash | Low (API) | ~5 files |
| D5 | List-toggle helper | shared | 4 | same intent, ordering differs | Med | 4 files |

---

## Tier 1: high impact, low risk

### 1. Per-account JSON repositories

**Similarity:** identical in 5 files; `delete` is identical in 9.

**Five full copies.** Only the value schema, the default value and the label differ:
- `src/main/notes/notes-repository.ts:24-49`
- `src/main/achievements/tracked-achievements-repository.ts:24-50`
- `src/main/legendary/tracker-state-repository.ts:24-50`
- `src/main/wallet/wallet-session-repository.ts:24-50`
- `src/main/dashboard/dashboard-preferences-repository.ts:32-60`

**What is repeated in each:**
- the same `storeFileSchema = { version: z.literal(1), accounts: z.record(...) }`
- `findByAccountId`, which returns `accounts[id] ?? DEFAULT`
- `update`, which loads, parses, saves and returns
- `delete`

**The same `delete` body** (`if (!(accountId in file.accounts)) return; const { [accountId]: _removed, ...remaining } …`) also appears in:
- `src/main/inventory/inventory-cache-repository.ts:36-41`
- `src/main/characters/map-completion-repository.ts:48-53`
- `src/main/dashboard/checklist-repository.ts:54-59`
- `src/main/legendary/progress-history-repository.ts:55-60`

**Same pattern for app-wide settings (2×, below rule of three):**
- `src/main/arcdps/arcdps-settings-repository.ts:38-56`
- `src/main/updates/app-settings-repository.ts:24-42`

**Proposed abstraction.** New file `src/main/storage/account-record-store.ts`, built on `createJsonFileStore`:
```ts
createAccountRecordStore<V>(o: { filePath: string; recordSchema: z.ZodType<V>; label: string })
  → { exclusive, read(file, id): V | undefined, write(file, save, id, v), delete(id): Promise<void> }

createFileAccountValueRepository<V>(o: {
  filePath: string; schema: z.ZodType<V>; storedSchema?: z.ZodType<V>; defaultValue: V; label: string
}) → { findByAccountId(id): Promise<V>, update(id, updater: (v: V) => V): Promise<V>, delete(id): Promise<void> }

createFileSettingsRepository<S>(o: { filePath; schema; storedSchema?; defaultValue: S; label })   // the 2 settings repositories
```
- The 5 identical repositories become thin wrappers. They keep their exported interface and type names.
- The other 4 build on the lower-level store and get `delete` from it.
- Dashboard preferences reads with `storedPreferencesSchema` (line 9) and writes with `dashboardPreferencesSchema` (line 46). Hence the `storedSchema` option.

**Risk: Low.** The on-disk format, `STORE_VERSION` and labels stay the same. It also enforces the CLAUDE.md rule that per-account stores delete their entry when an account is removed.

**Blast radius:** 9–11 repository files plus 1 new file. The existing repository tests should pass unchanged.

### 2. IPC handler read/write sequences

**Similarity:** near-identical, in 3 patterns. All under `src/main/ipc/`.

**(a) Parse with `accountReadInputSchema`, then call `service.x(accountId, { force })`.** 12×:
- `register-fractals-handlers.ts:10-13`
- `register-inventory-handlers.ts:19-22`, `:24-27`
- `register-killproof-handlers.ts:10-13`
- `register-mastery-points-handlers.ts:10-13`
- `register-minis-handlers.ts:10-13`
- `register-raids-handlers.ts:10-13`
- `register-wizards-vault-handlers.ts:13-16`
- `register-tracker-handlers.ts:51-54`
- `register-wallet-handlers.ts:26-29`
- `register-achievement-handlers.ts:37-40`
- `register-character-handlers.ts:33-36`

**(b) Parse with `accountIdInputSchema` only.** 11×:
- `register-bank-handlers.ts:10-12`
- `register-legendary-armory-handlers.ts:10-12`
- `register-materials-handlers.ts:10-12`
- `register-notes-handlers.ts:24`
- `register-tracker-handlers.ts:56-58`, `:96-98`
- `register-wallet-handlers.ts:31-33`
- `register-achievement-handlers.ts:46-48`
- `register-character-handlers.ts:48-50`
- `register-dashboard-handlers.ts:28-30`
- `register-account-handlers.ts:20`

**(c) Write: parse, then `await assertAccountExists(accountService, accountId)`, then write.** 15×:
- `register-tracker-handlers.ts:60-94` (5)
- `register-wallet-handlers.ts:35-63` (5)
- `register-achievement-handlers.ts:50-60`
- `register-character-handlers.ts:52-56`
- `register-checklist-handlers.ts:33-37`
- `register-dashboard-handlers.ts:32-38`
- `register-notes-handlers.ts:26-30`

**Also in these files:**
- An inline `z.object({ force: z.boolean() })` in `register-achievement-handlers.ts:14` and `register-provisioner-handlers.ts:7`.
- `async () => { x(); return null }` 8 times: `register-wiki-handlers.ts:19-42` (6), `register-account-handlers.ts:16-19` and `register-update-handlers.ts:15-18`.

**Proposed abstraction.** New file `src/main/ipc/account-handlers.ts`, next to `create-handler-registrar.ts`:
```ts
handleAccountRead(handle, channel, op, read: (accountId: string, opts: { force: boolean }) => Promise<unknown>)
handleAccountId(handle, channel, op, read: (accountId: string) => Promise<unknown>)
handleAccountWrite<S extends z.ZodObject<{ accountId: z.ZodString }>>(
  handle, accountService, channel, op, schema: S, write: (input: z.infer<S>) => Promise<unknown>)  // parse → assert → write
voidResult(fn: () => void): () => Promise<null>
```
Also add `publicReadInputSchema` to `ipc/input-schemas.ts`.

`register-wallet-handlers.ts:41-45` asserts the account before a *read*. That is intentional, so that handler should keep using `handleAccountWrite`.

**Risk: Low.** Channels and the result envelope stay the same. `handleAccountWrite` makes it impossible to forget `assertAccountExists`.

**Blast radius:** about 13 handler files. Handler tests should pass unchanged.

### 3. Time constants and UTC reset math

**Similarity:** constants identical; reset math same intent.

**`MS_PER_DAY` is declared 5 times:**
- `src/shared/characters.ts:5`
- `src/shared/pact-supply-agents.ts:3`
- `src/shared/dashboard-checklists.ts:6`
- `src/shared/legendary/eta/reset.ts:1` (exported at `:35`)
- `src/shared/event-timers/event-schedule.ts:39`

**Other time constants:**
- `MS_PER_WEEK`: `dashboard-checklists.ts:7`, `reset.ts:2`
- `MS_PER_MINUTE` / `MINUTE_MS`: `event-schedule.ts:38`, `renderer/src/components/event-timers/event-timeline.tsx:8`, `renderer/src/pages/event-timers-page.tsx:14`, `renderer/src/lib/use-now.ts:3`
- `SECONDS_PER_MINUTE`: `shared/characters.ts:3`, `renderer/.../character-card.tsx:11`, `renderer/.../combat-format.ts:5`
- `15_000` clock refresh: `next-world-boss.tsx:8`, `event-timers-page.tsx:10`, `wallet-session-control.tsx:14`

**"Next HH:00 UTC strictly after now", written 3 times:**
- `legendary/eta/reset.ts:18-20` (`nextDailyReset`, 00:00)
- `pact-supply-agents.ts:117-120` (`nextPactAgentMove`, 08:00)
- `event-schedule.ts:57-59` (`startOfUtcDay`)

**"Start of the current period", written by hand:** `dashboard-checklists.ts:21-27`.

**Layering smell:** `nextDailyReset`/`nextWeeklyReset` live in `legendary/eta/`, but they are imported by 3 main services (daily fractals, weekly raids, wizards vault), by `dashboard-checklists.ts` and by 6 renderer components.

**Proposed abstraction.** New file `src/shared/time.ts` containing:
- `MS_PER_MINUTE`, `MS_PER_HOUR`, `MS_PER_DAY`, `MS_PER_WEEK`, `SECONDS_PER_MINUTE`, `SECONDS_PER_HOUR`
- `startOfUtcDay(d)`
- `nextUtcTimeOfDay(now, hour, minute = 0)`
- `nextDailyReset`, `nextWeeklyReset`
- `currentDailyPeriodStart`, `currentWeeklyPeriodStart`

`legendary/eta/reset.ts` re-exports these so existing imports keep working. `CLOCK_REFRESH_MS` goes in `lib/use-now.ts`.

**Risk: Low.** These are pure functions, pinned by `reset.test.ts`, `pact-supply-agents.test.ts`, `dashboard-checklists.test.ts` and the event-schedule tests.

**Blast radius:** 6 shared files. Importers: 0 if you keep the re-exports, about 9 if you migrate them.

### 4. TTL, timeout and User-Agent constants

**Similarity:** identical values with identical "about this long" comments.

**Account-data TTL `5 * 60 * 1000`, 9×:**
- `fractals/daily-fractals-service.ts:8`
- `raids/weekly-raids-service.ts:9`
- `wallet/wallet-service.ts:7`
- `wizards-vault/wizards-vault-service.ts:8`
- `minis/minis-service.ts:10`
- `mastery-points/mastery-points-service.ts:11`
- `achievements/achievement-service.ts:19`
- `legendary/progress-service.ts:9`
- `characters/characters-service.ts:14`

**Trading Post TTL `15 * 60 * 1000`, 4×:**
- `prices/item-price-service.ts:5`
- `legendary/price-service.ts:6`
- `provisioner/provisioner-tokens-service.ts:7`
- `minis/minis-service.ts:14`

**Game-definition TTL `24 * 60 * 60 * 1000`, 5×:**
- `raids/weekly-raids-service.ts:11`
- `wallet/wallet-service.ts:9`
- `minis/minis-service.ts:12`
- `achievements/achievement-service.ts:17`
- `characters/game-data.ts:19`

**Request timeout `10_000`, 5×:**
- `gw2/gw2-client.ts:87`
- `wiki/wiki-content-service.ts:5`
- `wiki/semantic-ask.ts:5`
- `killproof/killproof-service.ts:6`
- `updates/github-release-checker.ts:6`

**User-Agent literal:**
- `killproof/killproof-service.ts:10`
- `wiki/wiki-content-service.ts:15`
- A versioned copy at `index.ts:335`. See bug B4.

**String `'Account not found.'`, 5×:**
- `assert-account-exists.ts:10`
- `account-service.ts:52`, `:91`
- `to-ipc-result.ts:20`
- `index.ts:340`

**Proposed abstraction.** All paths under `src/main/`:
- `cache/ttl-presets.ts`: `ACCOUNT_DATA_TTL_MS`, `TRADING_POST_TTL_MS`, `GAME_DEFINITIONS_TTL_MS`
- `http/defaults.ts`: `DEFAULT_REQUEST_TIMEOUT_MS`, `DEFAULT_USER_AGENT`
- `ACCOUNT_NOT_FOUND_MESSAGE` in `accounts/`

Services keep their injectable `*TtlMs` dependencies.

**Risk: Low.**

**Blast radius:** about 16 files; no test changes.

### 5. List-page scaffold

**Similarity:** identical or near-identical. Paths are relative to `src/renderer/src/pages/` unless shown.

**5a. Wrapper that renders nothing without an active account.** Identical, 10×. Each is `const { activeAccount } = useSession(); if (!activeAccount) return null; return <XView accountId=… />`:
- `bank-page.tsx:118-122`
- `materials-page.tsx:105-109`
- `minis-page.tsx:228-232`
- `wallet-page.tsx:123-127`
- `legendary-armory-page.tsx:134-138`
- `mastery-points-page.tsx:214-218`
- `killproof-page.tsx:145-149` (also passes `accountName`)
- `inventory-cleanup-page.tsx:142-146`
- `characters-page.tsx:126-130`
- `character-detail-page.tsx:127-134`

**5b. Page header.** Identical structure, 21× in 19 files: `header.page-header > div.page-header-text > h1.page-title + p.muted` plus an actions slot. For example:
- `bank-page.tsx:85-95`
- `materials-page.tsx:69-79`
- `minis-page.tsx:170-180`
- `wallet-page.tsx:72-82`
- `legendary-armory-page.tsx:96-106`
- `mastery-points-page.tsx:157-167`
- `killproof-page.tsx:102-111`
- `inventory-cleanup-page.tsx:103-113`
- `characters-page.tsx:52-62`
- `achievements-page.tsx:107-117`
- `dragon-response-missions-page.tsx:123-134`
- `combat-logs-page.tsx:21-27`
- `legendary-trinkets-page.tsx:67-74`
- `play-sessions-page.tsx:6-11`
- `event-timers-page.tsx:39-73`
- `home-page.tsx:65-85`
- `goal-page.tsx:65-76`, `:106-116`, `:152-162`

**5c. "· updated {relativeTime(new Date(x.fetchedAt), now)}".** Same intent, 13×:
- `bank:90`, `materials:74`, `minis:175`, `wallet:77`, `armory:101`, `mastery:162`
- `cleanup:108`, `characters:57`, `character-detail:86`, `achievements:112`, `drm:129`
- `components/dashboard/resource-section-head.tsx:22`
- `components/search/search-results.tsx:141`

**5d. Filter query state.** Near-identical, 6×: `useState('')`, then `useDeferredValue`, then repeated `.trim()`:
- `bank:73-75`, `materials:53-55`, `minis:151-155`
- `armory:83-85`, `mastery:142-144`, `cleanup:85-87`

`wallet-page.tsx:57` is a variant: it does not defer, and it trims inconsistently (`:111`).

**5e. "No X matching “q”." empty message.** Same intent, 10×:
- `bank:106-110`, `materials:90-96`, `minis:142-147`, `wallet:111`, `armory:117-125`
- `mastery:197-204`, `cleanup:131-135`, `achievements:163`
- `search-results.tsx:162`, `:199`

**Proposed abstraction:**
```ts
// lib/with-active-account.tsx
withActiveAccount<P>(View: ComponentType<P & { accountId: string; accountName: string }>)
// components/ui/page-header.tsx
PageHeader({ title: ReactNode, subtitle?: ReactNode, isSubtitleLive?: boolean, actions?: ReactNode, before?: ReactNode })
// lib/account-format.ts  (unit-testable in node)
updatedLabel(fetchedAt: string, now: Date, prefix = 'updated'): string
// lib/use-filter-query.ts
useFilterQuery(): { query, setQuery, deferred, trimmed, isFiltering }
// lib/format.ts
noMatchMessage(noun: string, query: string, fallback: string): string
```

Do **not** build one generic `<ListPage>`. Killproof, mastery points and minis branch too much for that.

**Risk: Low–Med.**
- `aria-live="polite"` is set on only some subtitles, so `PageHeader` needs it as a prop.
- `character-detail` and `combat-report` put custom nodes in the title.

**Blast radius:** about 19 page files plus 5 new files.

### 6. CSS toolbar, grid and widget-card families, plus dead rules

**Similarity:** identical. Paths are under `src/renderer/src/styles/`.

**Toolbars:**
- Gap 12px, identical: `.materials-toolbar` (`materials.css:2-7`), `.minis-toolbar` (`minis.css:2-7`), `.armory-toolbar` (`legendary-armory.css:2-7`), `.mastery-toolbar` (`mastery-points.css:48-53`).
- Gap 10px, identical: `.wallet-toolbar` (`wallet.css:26-31`), `.kp-toolbar` (`killproof.css:7-12`), `.boss-editor-toolbar` (`combat-logs.css:86-91`).

**Classes already leak across pages:**
- `materials-toolbar` is used by `bank-page.tsx:97`, `inventory-cleanup-page.tsx:115` and `characters-page.tsx:64`.
- `wallet-toolbar` and `wallet-search` are used by `achievements-page.tsx:154-155`.
- `material-category` and `material-grid` are used by `bank-page.tsx:32,41,56-57` and `inventory-cleanup-page.tsx:67-68`.

**Tile grids.** The same block (`display:grid; grid-template-columns: repeat(auto-fill, minmax(N,1fr)); gap; margin:0; padding:0; list-style:none`) appears in:
- `materials.css:13-20`
- `minis.css:9-16`
- `legendary-armory.css:13-20`
- `mastery-points.css:2-9`
- `killproof.css:20-27`
- `legendary-trinkets.css:2-9`
- `wallet.css:47-54`

More candidates, found by grep but not checked line by line: `characters.css:220,488`, `goal.css:20,81,292`, `achievements.css:4,269,295`.

**List reset.** `list-style:none` appears about 35 times in 16 files, almost always together with `margin:0; padding:0`.

**Section head margin.** `.X-category .section-head { margin-bottom: 10px }` appears in `materials.css:9-11`, `legendary-armory.css:9-11` and `mastery-points.css:55-57`. `minis.css:55-57` has the same rule with 4px.

**Home widget cards** (all in `home.css`):

| Part | Copy 1 | Copy 2 | Copy 3 |
|---|---|---|---|
| Card | `.fractals-card` 154-159 | `.raids-card` 224-229 | `.pact-agents-card, .provisioner-card` 273-279 |
| Head | 161-166 | 231-236 | 281-287 |
| Count | 168-170 | 238-240 | 289-292 |

**Divided rows** (all in `home.css`): `.raids-wing` 249-260, `.pact-agent` 300-311, `.provisioner-merchant` 340-351.

**Check labels** (all in `home.css`): `.pact-agent-check` 317-326, `.provisioner-check` 384-394.

**Dead or duplicate rules:**
- `goal.css:42-45` duplicates `:88-91`.
- `goal.css:47-52` and `:93-95` both declare `.piece-card-head`. Merge `flex-wrap`.
- `wallet.css:38-45` (`.wallet-search input`) is fully covered by `shell.css:287-294` (`.search-field input`).

**Proposed abstraction.** New shared classes in `components.css`:
- `.toolbar` and `.toolbar--tight`
- `.tile-grid { grid-template-columns: repeat(auto-fill, minmax(var(--tile-min, 96px), 1fr)) }`
- `.list-reset`
- `.list-section .section-head`
- `.widget-card`, `.widget-card-head`, `.widget-count`
- `.divided-list > * + * { border-top: 1px solid var(--divider) }`
- `.check-label`

Delete the dead rules. Keep the old class names as aliases for one commit, then migrate the TSX.

**Risk: Low.** A 2px gap change is possible if the two toolbar gaps are unified. Removing the dead rules is no risk.

**Blast radius:** about 12 CSS files and about 10 TSX files.

### 7. Shared Zod schemas and types

**Similarity:** identical shapes.

**Count-per-id record.** `z.record(z.string(), z.number().int().nonnegative())`, 4×:
- `src/shared/wallet-session.ts:13` (`walletBalancesSchema`)
- `src/shared/item-session.ts:6` (`itemCountsSchema`)
- `src/shared/legendary/tracker-types.ts:177` (`countsSchema`)
- `src/shared/legendary/eta/rates.ts:6` (`countsSchema`)

**Item ref `{ itemId, name, icon, rarity }`.** 7×, mixing interfaces and schemas:
- `characters.ts:15-20` (`ItemRef`)
- `bank.ts:6-12` (`BankItem`)
- `materials.ts:3-10` (`MaterialSlot`)
- `inventory-cleanup.ts:31-34`
- `inventory.ts:16-20` (schema)
- `item-session.ts:14-18` (schema, built from `ItemRef` by hand-kept sync)
- `provisioner-tokens.ts:206-210` (no `itemId`)

**`{ accountId: string; force: boolean }`.** Written inline 13 times in `src/shared/ipc.ts`: lines 139, 152, 154, 158, 164, 172, 184, 192, 196, 200, 209, 232, 245. The schema already exists as `src/main/ipc/input-schemas.ts:12` (`accountReadInputSchema`).

**`achievementTierSchema`.** Identical in `src/main/gw2/gw2-schemas.ts:445` and `src/shared/achievements.ts:11` **(2× – below rule of three)**.

**Empty `ProgressSnapshot`.** `legendary/evaluate.ts:27-37` (`EMPTY_SNAPSHOT`) and `legendary/test-fixtures.ts:4-17` **(2× – below rule of three)**.

**Item schemas for `/v2/items`.** Three partial schemas exist: `gw2-schemas.ts:349-360`, `:363-371` and `:277-297`. Each is fetched separately. Same intent. Medium risk, because `type` is optional in one and required in another, so this one is listed under Tier 2 effort.

**Proposed abstraction:**
- `src/shared/schemas.ts` with `idCountsSchema`. Keep the old names as aliases.
- `src/shared/item-ref.ts` with `itemRefSchema` and `ItemRef = z.infer<…>`. Derive the others with `.extend()` or `& { count }`.
- `src/shared/ipc-inputs.ts`: move `accountIdInputSchema` and `accountReadInputSchema` here, export `AccountReadInput`, and use it in `GwHelperApi`. `main/ipc/input-schemas.ts` re-exports them.
- Export `achievementTierSchema` from shared, and export `emptySnapshot(fetchedAt = '')` from `tracker-types.ts`.

**Risk: Low.** The runtime schemas don't change, and the item-ref change is type-only. Don't rename `itemName` in `provisioner-tokens.ts`, because that is a public shape.

**Blast radius:** about 10 files.

### 8. Legendary snapshot accessors

**Similarity:** identical expressions.

**`snapshot?.achievements[String(id)]`, 9×:**
- `src/shared/legendary/evaluate.ts:69,105,110,116,122,176`
- `eta/needs.ts:19`
- `envoy-raid-bosses.ts:133,137`

**`snapshot?.items[String(id)] ?? 0`, 4×:**
- `derived/piece-slots.ts:27`
- `trinket-components.ts:13`
- `allocate.ts:41,46`

**"Achievement done or bit set", 3×:**
- `evaluate.ts:115-118`
- `evaluate.ts:173-179`
- `envoy-raid-bosses.ts:136-141`

**Single-achievement guard** (`step.check.kind !== 'achievement' || step.check.ids.length !== 1`): `evaluate.ts:175` and `eta/needs.ts:18`.

**`goal.phases.flatMap(p => p.steps)`, 3×:** `goals.ts:16`, `goals.ts:80`, `eta/needs.ts:12-14`.

**Proposed abstraction.** New file `src/shared/legendary/snapshot-access.ts`:
```ts
achievementEntry(snapshot, id)
ownedCount(snapshot, kind: 'items' | 'currencies', id)
areBitsDone(snapshot, achievementId, bits: readonly number[])
singleAchievementId(step): number | null
goalSteps(goal): Step[]
```

**Risk: Low.** Pure functions, well covered by the evaluate, envoy, derived and allocate tests.

**Blast radius:** 7 files.

### 9. Group filter and unlock-status filter

**"Filter items inside groups, then drop empty groups."** Near-identical, 3×:
- `src/shared/materials.ts:37-51`
- `src/shared/legendary-armory.ts:58-72`
- `src/shared/bank.ts:46-52`

**Status filter `all | unlocked | missing`:**
- Types: `minis.ts:52` (uses `locked`), `mastery-points.ts:50`, `legendary-armory.ts:36`
- Matchers: `minis.ts:84-88`, `mastery-points.ts:77-81`, `legendary-armory.ts:51-55`
- Identical renderer `STATUS_OPTIONS`: `pages/legendary-armory-page.tsx:17-21`, `pages/mastery-points-page.tsx:26-30`
- `{ value: X; label: string }[]` option arrays are declared in 15 renderer files.

**Proposed abstraction:**
- `src/shared/collections.ts`:
  - `filterGroups<G, I>(groups, key, keep: (item: I) => boolean): G[]`
  - `matchesUnlockStatus(isUnlocked: boolean, status): boolean`
  - `type UnlockStatusFilter`. Keep the three existing type names as aliases.
  - `UNLOCK_STATUS_OPTIONS`
- `SegmentedOption<T>` exported from `components/ui/segmented-control.tsx`.

**Risk: Low.** Note that bank keeps all tabs untouched for a blank query; the helper must keep that behaviour.

**Blast radius:** 3 shared + 2 page files + type imports. Tests: `materials`, `legendary-armory`, `bank`, `minis`, `mastery-points`.

---

## Tier 2: high impact, medium risk

> Before any change in findings 10–11, add a snapshot test of `LEGENDARY_GOALS.flatMap(g => g.materials)` and of every step and phase id. Step ids are persisted in `TrackerState.manual` and in notes, so they must stay byte-identical.

### 10. Legendary material blocks

**10a. The eight T6 materials are hand-written four times.** Identical.
- `src/shared/legendary/sets/obsidian.ts:51-61` (`MIGHT_T6_SOURCES`, `MAGIC_T6_SOURCES`, `T6_PER_SET`) and `:149-204` (8 blocks)
- `src/shared/legendary/sets/perfected-envoy.ts:12-22` and `:108-163` (8 blocks)
- `src/shared/legendary/trinkets/shared-gifts.ts:60-109`: `T6_FAMILIES` plus `condensedT6Materials`, which is already table-driven but adds a `[family.gift, 100]` source
- `src/shared/legendary/eta/catalog.ts:174-181`: the same 8 `(id, label, ITEM.x)` triples

**10b. The same material header in every definition.** Identical `id`, `label`, `group` and (usually) `source`:
- **mystic-clover**, 5×: `obsidian.ts:64-74`, `perfected-envoy.ts:32-38`, `shared-gifts.ts:114-120`, `endless-summer.ts:139-144`, `strife-unending.ts:37-42`
- **spirit-shard**, 5×: `obsidian.ts:100-109`, `perfected-envoy.ts:46-55`, `shared-gifts.ts:262-273`, `conflux.ts:113`, `transcendence.ts:122`
- **karma**, 3×: `endless-summer.ts:206`, `stella-radians.ts:85`, `mounts/siege-turtle.ts:130`
- **3× each:** glob-of-ectoplasm, obsidian-shard, shard-of-glory, gift-of-battle
- **2× each:** legendary-insight, orichalcum-ingot, mystic-runestone, badge-of-honor, funerary-incense, testimony, wvw-ticket

`eta/catalog.ts:154-157` says catalog ids must match `MaterialTarget.id`, but nothing enforces that.

**10c. Map-currency material builders.** Near-identical, **(2× – below rule of three)** plus a similar third:
- `trinkets/aurora.ts:66-69` and `trinkets/vision.ts:57-60`
- `stella-radians.ts:29-32` has the same shape.

**Proposed abstraction:**
```ts
// legendary/materials/t6.ts  (move T6_FAMILIES here)
t6Materials(perSet: number, sources: { might: readonly SourceTuple[]; magic: readonly SourceTuple[] },
            opts?: { includeFamilyGift?: boolean }): MaterialTarget[]
// legendary/materials/registry.ts
MATERIAL_INFO: Record<MaterialId, { label; group; source }>
material(id: MaterialId, check: AmountCheck, overrides?: Partial<Pick<MaterialTarget, 'label' | 'source' | 'consumedBy'>>): MaterialTarget
// shared-gifts.ts
mapCurrencyMaterial(amount: number, extraContainers: readonly number[]) => (id, label, itemId, gift, source) => MaterialTarget
```
- `condensedT6Materials` becomes `t6Materials(..., { includeFamilyGift: true })`.
- `ETA_RESOURCES` reads its labels from `MATERIAL_INFO`.
- The `MaterialId` union catches id typos at compile time.

**Risk: Med.** These are data definitions verified against the live API. The armor sets must **not** gain the family-gift source.

**Blast radius:** about 15 definition files plus `catalog.ts`. Tests: `sets`, `trinkets`, `derived`, `allocate`.

### 11. Legendary step and phase builders

**11a. Collection steps.** Near-identical.

Three private builders exist:
- `sets/obsidian.ts:27-43` (`arcanumStep`)
- `trinkets/aurora.ts:47-63` (`collection`)
- `trinkets/vision.ts:44-54` (`visionsCollection`)

About 12 more are written by hand:
- `coalescence.ts:133-141`, `:159-167`, `:174-182`
- `strife-unending.ts:117-125`, `:135-143`
- `mounts/siege-turtle.ts:210-217`
- the steps ending at `aurora.ts:263`, `vision.ts:221`, `stella-radians.ts:200`, `endless-summer.ts:438` and `perfected-envoy.ts:228`

An inline `check: { kind: 'achievement', ids: [...] }` appears 30× in 10 files. `check-builders.ts` has no achievement builder.

**11b. "Craft" phase.** Identical, 4×: `aurora.ts:318`, `conflux.ts:262`, `coalescence.ts:241`, `vision.ts:276`. Variants with extra steps: `strife-unending.ts:213`, `stella-radians.ts:232`, `transcendence.ts:278`, `endless-summer.ts:449`.

**11c. Single-variant gift part in `pieceRecipe`.** Identical, 5×: `obsidian.ts:451`, `:462-467`; `perfected-envoy.ts:329`, `:330`, `:331-336`.

**Proposed abstraction.** In `legendary/check-builders.ts` and `trinkets/shared-gifts.ts`:
```ts
achievementCheck(...ids: number[]): Check
collectionStep({ id, label, achievementId, detail?, wikiPath?, items: readonly SubStep[] | number, etaResource? }): Step
craftPhase(goalId: string, name: string, extraSteps: Step[] = []): Phase
giftPart(id: string, label: string, itemId: number): PiecePart
```
`collectionStep` should build `wikiPath` with a global replace, which fixes bug B5. Check that `toWikiPagePath` keeps colons as they are before using it.

**Risk: Med.** Step ids are persisted.

**Blast radius:** about 10 definition files. Tests: `sets`, `trinkets`, `mounts`, `trinket-model`.

### 12. Error classes share identical structure

**Similarity:** identical, 8×. Each is `class X extends Error { constructor(message) { super(message); this.name = 'X' } }`:
- `AccountError`: `src/main/accounts/account-service.ts:7-12`
- `ArcdpsError`: `src/main/arcdps/arcdps-service.ts:17-22`
- `CombatLogError`: `src/main/combat-logs/combat-log-service.ts:27-32`
- `EncounterSummaryError`: `src/main/combat-logs/encounter-summary.ts:56-61`
- `KillproofError`: `src/main/killproof/killproof-service.ts:35-40`
- `WikiContentError`: `src/main/wiki/wiki-content-service.ts:41-46`
- `WikiAskError`: `src/main/wiki/semantic-ask.ts:11-16`
- `UpdateError`: `src/main/updates/github-release-checker.ts:13-18`

`toUserMessage` (`ipc/to-ipc-result.ts:18-36`) has to list each class by hand, which is how B1 and B2 happened.

**Proposed abstraction.** New file `src/main/errors.ts` with `export class UserFacingError extends Error { constructor(message: string, name: string) }`:
- Each class becomes a one-line subclass.
- `toUserMessage` checks `instanceof UserFacingError`.
- Set `name` explicitly, because minifiers mangle `new.target.name`.

These classes carry extra fields and stay separate, or subclass with those fields: `Gw2ApiError` (`status`, untrusted message), `DpsReportError` (`isRateLimited`), `CharacterNotFoundError`, `AccountNotFoundError`.

`combat-log-service.ts:111-113` (`toUserMessage` for upload status) can reuse the same `instanceof` check.

**Risk: Med. ⚠ behaviour change.** Killproof and wiki-ask messages become visible, which fixes B1 and B2. This needs sign-off.

**Blast radius:** 9 files. Tests that assert `name` or `instanceof` keep passing.

### 13. HTTP fetch, timeout, status check and JSON parse

**Similarity:** near-identical, 6×. Each does `fetchImpl(url, { headers: { 'User-Agent' }, signal: AbortSignal.timeout(ms) })`, throws a domain error on network failure or `!ok`, then calls `response.json().catch(() => null)`.

| Location | Differences |
|---|---|
| `src/main/wiki/wiki-content-service.ts:144-156` | Same as semantic-ask, apart from the error class, message wording and UA source |
| `src/main/wiki/semantic-ask.ts:46-58` | `WikiAskError`, fixed UA |
| `src/main/killproof/killproof-service.ts:108-123` | 404 means `not-found`; sends an `Accept` header |
| `src/main/combat-logs/dps-report-client.ts:89-102` (+ `ensureOk` 74-80) | 429 means rate-limited; a bad body throws |
| `src/main/gw2/gw2-client.ts:203-233` | Reads `errorBodySchema`; logs Zod issues |
| `src/main/updates/github-release-checker.ts:35-42` | No network catch; `.parse` throws a raw `ZodError` |

**Proposed abstraction.** New file `src/main/http/fetch-json.ts`:
```ts
fetchJson(fetchImpl, url, {
  headers, timeoutMs, init?,
  errors: { network: () => Error; status: (r: Response) => Promise<Error> | Error },
  onResponse?: (r: Response) => unknown | undefined,   // early return, e.g. killproof 404
}): Promise<unknown>
```
Migration order:
1. The two wiki functions.
2. Killproof.
3. dps.report.
4. Leave `gw2-client` last, or leave it out.

**Risk: Med.** The error wording is user-facing and asserted in tests, so pass the messages through unchanged.

**Blast radius:** 4–6 files.

### 14. Renderer data hooks

**14a. One-shot `window.gwHelper` load with an `isCurrent` guard.** Same intent, 7×:
- `components/achievements/achievement-objectives.tsx:18-32`
- `components/wiki/wiki-article.tsx:22-36`
- `components/search/use-wiki-search.ts:26-41`
- `components/notes/notes-context.tsx:24-37`
- `components/dashboard/use-dashboard-preferences.ts:32-51`
- `components/achievements/use-tracked-achievements.ts:35-53`
- `wallet-session/wallet-session-context.tsx:29-42`

`updates/update-context.tsx:24-31` is an unguarded variant.

These can't use `useIpcResource`, because their fetchers depend on arguments.

**14b. Optimistic updates.**
- Load-and-save hooks, near-identical **(2× – below rule of three, identical intent)**: `components/dashboard/use-dashboard-preferences.ts:21-75` and `components/achievements/use-tracked-achievements.ts:24-84`.
- Overlay on `useAccountResource` **(2×)**: `components/dashboard/use-checklist.ts:16-48` and `components/characters/use-characters.ts:49-77`.

**14c. Async action runner (busy + error).** Same intent, 3×:
- `wallet-session/wallet-session-context.tsx:44-57`
- `updates/update-context.tsx:33-40`
- `lib/use-ipc-resource.ts:74-87`

`components/settings/account-settings-card.tsx:22-29` is similar.

**Proposed abstraction:**
```ts
// lib/use-ipc-query.ts
useIpcQuery<T>(fetch: (() => Promise<IpcResult<T>>) | null, deps: unknown[], opts?: { key?: string })
  → { data: T | null, error: string | null, isLoading: boolean }
// lib/use-optimistic-account-value.ts
useOptimisticAccountValue<T>(accountId, load, fallback: T)
  → { value, isLoaded, error, update(next: (prev: T) => T, save: () => Promise<IpcResult<T>>) }
useOptimisticOverlay<T>(accountId, resource, isCurrent?: (saved, fresh) => boolean)
// lib/use-async-action.ts
useAsyncAction() → { isBusy, error, run<T>(fn: () => Promise<T>): Promise<T | null> }
```
Start `useIpcQuery` with the three simplest cases: objectives, notes and wallet-session. `wiki-article` and `use-wiki-search` need the `key` option.

**Risk: Med.**
- Race handling differs. The dashboard and tracked-achievement hooks check `accountIdRef`; the checklist and map-completion hooks don't.
- `useIpcResource` counts concurrent busy actions; the others use a boolean.

**Blast radius:** about 12 files plus 3 new ones. The hooks can't be unit-tested in the node environment, so test the extracted pure parts instead.

### 15. Renderer UI components

**15a. Item card tile.** Near-identical **(2×)**:
- Components: `ArmoryTile` (`pages/legendary-armory-page.tsx:35-57`) re-implements the `card` variant of `ItemTile` (`components/ui/item-tile.tsx:63-90`).
- CSS: `.armory-tile*` (`legendary-armory.css:22-65`) matches `.material-tile*` (`materials.css:22-65`) property for property. The only differences are the count colour and the state modifiers.
- Proposal: add `ItemTile({ countLabel?, tone?: 'gold' | 'accent', state?: 'empty' | 'locked' | 'complete' })` and a `.item-card` family in `components.css`.
- `MiniTile` (`minis-page.tsx:77-100`) stays separate: it has a gold frame, a price line and a locked state.

**15b. Spinning refresh button outside `RefreshButton`.** Near-identical, 6×:
- `ui/refresh-button.tsx:9-16` (the shared one)
- `shell/top-bar.tsx:74-77`
- `dashboard/resource-section-head.tsx:23-26`
- `search/search-results.tsx:144-153`
- `wallet/wallet-session-control.tsx:75-78`
- `settings/account-settings-card.tsx:55-58`

Proposal: add `RefreshButton({ label?, busyLabel?, variant?: 'secondary' | 'compact' | 'link', iconSize?: 14 | 16, className?, onMouseDown? })`.

**15c. Stat tile / big number.** Same intent, 4 components and 6 CSS classes.

Components:
- `achievements/achievement-summary.tsx:7-14`
- `combat-logs/combat-report.tsx:115-132`
- `wallet-page.tsx:89-95`
- `dragon-response-missions-page.tsx:147-149`

Value CSS:
- `achievements.css:12-16` (18px)
- `combat-logs.css:273-278` (22px)
- `dragon-response-missions.css:12-16` (22px)
- `wallet.css:19-24` (20px, gold)
- `killproof.css:48-54` (18px, gold)
- `mastery-points.css:41-46` (18px, accent)

Rows: `achievements.css:2-6`, `combat-logs.css:261-265`, `wallet.css:1-5`.

Proposal: `components/ui/stat-tile.tsx` as `StatTile({ label, value, icon?, tone?: 'default' | 'gold' | 'done', size?: 'lg' | 'xl' })`, plus `.stat-row`, `.stat-tile` and `.stat-value`.

**15d. Section with heading and "x / y" count.** Same intent, 7×. Each is `section[aria-labelledby] > .section-head > h2.section-label + span.faint.small`, then a grid:
- `bank-page.tsx:28-52`
- `materials-page.tsx:29-49`
- `legendary-armory-page.tsx:59-79`
- `minis-page.tsx:115-140`
- `mastery-points-page.tsx:107-135`
- `components/characters/inventory-section.tsx:4-32` (uses `h3`)
- `killproof-page.tsx:24-42`

Proposal: `components/ui/counted-section.tsx` as `CountedSection({ id, title, count?: { done, total, label }, level?: 2 | 3, action?, description?, className?, children })`.

**15e. Home dashboard section shell and card head.**
- Section shell, near-identical, 4×: `ResourceSectionHead`, then `LoadError`, then the card or a `<Skeleton count={4} height={32}/>` placeholder.
  - `dashboard/daily-fractals-section.tsx:87-113`
  - `weekly-raids-section.tsx:58-84`
  - `provisioner-tokens-section.tsx:133-160`
  - `wizards-vault-section.tsx:13-38`
- Card head "x / y done · Resets in {countdown}", 5×:
  - `daily-fractals-section.tsx:17-22`
  - `weekly-raids-section.tsx:23-28`
  - `provisioner-tokens-section.tsx:107-113`
  - `pact-agents-section.tsx:24-32`
  - `wizards-vault-card.tsx:84-87`
- "Resets in {countdown(nextXReset(now), now)}", 6×: the 5 above plus `reset-timers.tsx:13`.

Proposal:
- `components/dashboard/resource-section.tsx` as `ResourceSection<T>({ id, title, state, errorSubject, skeletonClassName, extraErrors?, children: (data, now) => ReactNode })`
- `WidgetCardHead({ summary, resetsAt, now })`
- `ResetsIn({ period, now })`

**Risk: Med (visual).** There are no component tests. Keep font sizes, heading levels and spacing per use.

**Blast radius:** about 25 TSX files plus 6 CSS files.

### 16. Cache helpers

**16a. `createTtlCache<'all', V>` used as a single-value cache.** 9×:
- `fractals/daily-fractals-service.ts:30`
- `raids/weekly-raids-service.ts:33`
- `wallet/wallet-service.ts:32`
- `minis/minis-service.ts:55-57` (3)
- `provisioner/provisioner-tokens-service.ts:26-27` (2)
- `legendary/price-service.ts:26`

`provisioner-tokens-service.ts:26` uses `ttlMs: Infinity`, which is exactly `loadOnce`.

**16b. Shared in-flight promise.** Same intent, 4×:
- `inventory/inventory-service.ts:66, 107-111`
- `wiki/wiki-content-service.ts:203-212`
- `achievements/achievement-service.ts:83, 112-117`
- `characters/game-data.ts:65-77`

**16c. Hand-rolled TTL caches:**
- `characters/characters-service.ts:60-91` (`Cached<T>` with `fetchedAt`)
- `legendary/progress-service.ts:86, 137-151` (skips caching partial snapshots)

**16d. Per-account get/clear boilerplate.** 8×:
- `daily-fractals-service.ts:52-55`
- `weekly-raids-service.ts:47-51`
- `wallet-service.ts:61-65`
- `wizards-vault-service.ts:76-80`
- `minis-service.ts:115-119`
- `killproof-service.ts:125-129`
- `achievement-service.ts:176,186-188`
- `mastery-points-service.ts:125-130`

**Repeated dependency types:**
- `getApiKey: (accountId: string) => Promise<string>`: 14×
- `Readonly<{ force?: boolean }>`: 15×
- `now = () => new Date()`: 23×

**Proposed abstraction.** In `src/main/cache/`:
- `createTtlValue<V>(load, opts) → (options?) => Promise<V>`
- `createInFlight<K, V>() → (key, load) => Promise<V>`. Use it explicitly; do **not** fold it into `createTtlCache`, because that would change concurrent behaviour.
- A `shouldCache?: (v) => boolean` option on `TtlCacheOptions`.
- `createAccountCache<V>({ ttlMs, now, notAfter?, load }) → { get, clear }`. Optional.
- Exported types `ReadOptions` and `GetApiKey`.

**Risk: Low–Med.**

**Blast radius:** about 10–14 service files. Tests unchanged.

**Look-alikes, leave as is:**
- `prices/item-price-service.ts:18-56` (multi-key batch cache)
- `achievement-service.ts:119-130` (serves the stale cache when the API errors)
- the wiki search cache with its 100-entry cap

---

## Tier 3: lower impact or cosmetic

### 17. `src/main/index.ts` composition root

**`onRemoved`** (`:249-269`): 10 `clear(id)` calls and 9 `await repo.delete(id)` calls. Proposal: `accountCaches[]` and `accountStores[]` arrays plus a loop.

**`broadcast`** (`:167-171`) is defined, but `:381-385` repeats its body **(2×)**.

**`createFileX(join(userDataPath, X_FILE_NAME))`**, 15×. Proposal: a local `dataFile(name)` helper.

**`getAccountName`** (`:338-342`) re-implements `assert-account-exists.ts:9-10`. Proposal: `findAccountOrThrow(accountService, id)`, with `assertAccountExists` built on it.

**`{ gw2Client, getApiKey: accountService.getApiKey }`**, about 12×. Proposal: a shared `accountDeps` object.

**Risk:** Low. **Blast radius:** 1–2 files.

### 18. Preload invoke and subscribe boilerplate

`src/preload/index.ts:10-133` contains 64 lines of `(x) => ipcRenderer.invoke(IPC_CHANNELS.y, x)` and 3 identical subscribe/unsubscribe blocks (`:102-107`, `:116-120`, `:134-138`).

**Proposed abstraction:**
```ts
const invoke = (channel: string) => (input?: unknown) => ipcRenderer.invoke(channel, input)
const subscribe = <T>(channel: string) => (listener: (payload: T) => void) => { …; return () => removeListener }
```
`subscribe` must keep forwarding only the payload, never the `IpcRendererEvent`.

**Risk:** Low. **Blast radius:** 1 file. Full generation is deferred as D1.

### 19. Small utilities

| Pattern | Locations | Proposal | Sim. | Risk |
|---|---|---|---|---|
| localStorage read/store helpers | `navigation/goal-visibility.ts:26-40`, `navigation/starred-trinkets.ts:31-45`, `theme/theme.ts:12-27`, `session/remembered-account.ts:3-26`, `components/wiki/wiki-panel.tsx:18-33` | `lib/stored-value.ts`: `createStoredValue<T>(key, { parse, serialize? })` | same intent ×5 | Low |
| Persisted-state providers | `goal-visibility-context.tsx:14-30`, `starred-trinkets-context.tsx:15-32`, `theme-context.tsx:19-44` | `usePersistentState(storedValue)` | near-identical ×3 | Low |
| Inline `<p className="error-text" role="alert">` | 17× (e.g. `home-page.tsx:88`, `achievements-page.tsx:122`, `login-page.tsx:39,44`, `note-editor.tsx:57`) | `components/ui/error-text.tsx`; `LoadError` builds on it | same intent | Low |
| `.filter(Boolean).join(' ')` classNames | `progress-bar.tsx:15-17`, `achievement-row.tsx:50-57`, `sidebar.tsx:31-33` (+28 ternaries) | `lib/class-names.ts` `cx()` | same intent | Low |
| Required-context guard | 11 `useX` hooks throw outside their provider; `.Provider` and the bare context are mixed (e.g. `theme-context.tsx:43`, `update-context.tsx:55`) | `lib/create-required-context.ts` | identical | Low |
| Icon image + placeholder | `ui/item-tile.tsx:52-56,73-84`, `legendary-armory-page.tsx:47-51`, `achievement-row.tsx:62-66`, `tracked-achievements-section.tsx:29`, `item-change-list.tsx:16-20` | `components/ui/icon-image.tsx` | same intent ×6 | Low |
| Wiki link by item name `open(toWikiUrl(toWikiPagePath(name)))` | `item-tile.tsx:39`, `provisioner-tokens-section.tsx:41`, `legendary-armory-page.tsx:45`, `minis-page.tsx:89`, `dragon-response-missions-page.tsx:93` | `openPage(name)` on the wiki context | identical ×5 | Low |
| Goal page layout | `pages/goal-page.tsx:50-97`, `99-144`, `146-175` | `components/goal/goal-layout.tsx` | near-identical ×3 | Low–Med |
| Unstyled title buttons | `legendary-trinkets.css:25-39`, `dragon-response-missions.css:86-100`, `achievements.css:331-343`, `characters.css:44-55`, `combat-logs.css:325-332` | `.unstyled-button` base. Confirm the hover colours first | near-identical ×5 | Low–Med |
| Hard-coded shadows, backdrops and radii | `components.css:310,640-641`, `search.css:28,202,211`, `home.css:21`, `characters.css:372`; 6px radius ×12, 4px ×7; `.piece-card` (`goal.css:24-32`) re-implements `.card` | `--shadow-popover`, `--shadow-modal`, `--backdrop`, `--text-shadow-on-image`, `--radius-xs`, `--radius-icon` in `tokens.css` | same intent | Low–Med |
| Date formatting done inline | `account-settings-card.tsx:12-14` (shadows `lib/format.ts:23` `formatDate`), `:33,:36`; `character-card.tsx:21-32`; `reset-timers.tsx:9` | `formatDateTime` and `formatShortDate` in `lib/format.ts` | same intent | Low |
| Currency amount and signed delta formatting, plus the change row | `wallet-page.tsx:32-34`, `wallet-change-list.tsx:6-13,16-35`, `item-change-list.tsx:4-7,10-35` | `formatCurrencyAmount`, `formatSignedDelta` and `<ChangeRow>` **(2× – below rule of three)** | identical | Low |
| Native `<dialog>` open/close effect | `ui/confirm-dialog.tsx:14-21`, `wallet/wallet-session-control.tsx:28-35` | `lib/use-modal-dialog.ts` **(2×)** | identical | Low |
| External-link button | `killproof-page.tsx:76-83`, `combat-report.tsx:172-175` | `components/ui/external-link-button.tsx` **(2×)** | identical | Low |
| `chunk` | `gw2/gw2-client.ts:256-259`, `minis/mini-acquisitions.ts:115-117`, `bank/bank-service.ts:21-24` | `src/shared/chunk.ts` | identical ×3 | Low |
| 404 → `[]` | `gw2-client.ts:240-247`, `:278-290`, `:293-301` | A local `emptyOn404()` | identical ×3 | Low |
| Serial queue | `storage/json-file-store.ts:30-37`, `arcdps/arcdps-service.ts:73-80` (+ `combat-log-service.ts:128,207`, same intent) | `src/main/async/serial-queue.ts` | identical | Low |
| Chat-link base64 and little-endian bytes | `shared/map-chat-link.ts:6-7`, `shared/build-chat-link.ts:55-57,63-65,96` | `src/shared/chat-link.ts`: `encodeChatLink` and `uint16LE`/`uint32LE` **(2×)** | near-identical | Low |
| `after - before` | `item-session.ts:57-59`, `wallet-session.ts:86-88` | `delta()` **(2×)** | identical | Low |
| Min/max-by reduce | `minis.ts:114-116`, `provisioner-tokens.ts:221-224`, `eta/estimate.ts:149-152` | `minBy`/`maxBy` in `shared/collections.ts` | same intent | Low |
| Group into a Map in first-seen order | `mastery-points.ts:94-107`, `story-journal.ts:45-48`, `fractals.ts:37,49` | `groupBy` | same intent | Low |
| Done/total counting | `raids.ts:59-62`, `fractals.ts:64-67`, `story-journal.ts:71-74`, `map-completion-maps.ts:270-279`, `legendary/evaluate.ts:187-190`, `dragon-response-missions.ts:259-260` | `src/shared/progress.ts` with `countDone()`. Callers keep their own field names | same intent ×6 | Low |
| `inventory.ts` re-implements `toQueryWords` | `inventory.ts:43-51` vs `search-text.ts` | Use `toQueryWords` and `normalizeSearchText` | identical | Low |
| `isActiveKeyLine` | `arcdps/ini.ts:45-51`, `:95-99` | Private helper **(2×)** | identical | Low |

### 20. Duplicated GW2 IDs and constants

| Item | Locations | Proposal | Risk |
|---|---|---|---|
| `giftOfResearch: 97655` | `legendary/gw2-ids.ts:24`, `legendary/trinkets/trinket-ids.ts:57` | Remove it from `SHARED_ITEM` and use `ITEM.giftOfResearch`. The header of `trinket-ids.ts:4` already says shared IDs live in `gw2-ids.ts` | Low |
| `COPPER_PER_GOLD` | Lives in `legendary/tracker-types.ts:205,251`; imported by `provisioner-tokens.ts`, `inventory-cleanup.ts` and `renderer/lib/format.ts`. `eta/catalog.ts:52` defines `RUNESTONE_COPPER = 10_000` | Move it next to `COIN_CURRENCY_ID` in `wallet.ts` and re-export it. Write `RUNESTONE_COPPER = 1 * COPPER_PER_GOLD` | Low |
| Glob of Ectoplasm `19721` | `provisioner-tokens.ts:49` (literal), `gw2-ids.ts:10` | Optional, because it couples the provisioner module to legendary IDs | Low |
| `weeklyCap()` not used | `eta/catalog.ts:160-171` | Use the existing helper | Low |
| Armor-set keys hard-coded | `tracker-types.ts:226-228,244` | Build them from `ARMOR_SET_IDS` | Low |
| Goal order written twice | `tracker-types.ts:4-16` vs `sets/index.ts:5`, `trinkets/index.ts:13-23`, `mounts/index.ts:5` | Add a test asserting the orders match, not an abstraction | Low |
| Widget id strings as checklist ids | `dashboard.ts:3-12` vs `dashboard-checklists.ts:9` | Type them as `Extract<DashboardWidgetId, …>` | Low |

---

## Deferred: high risk or needs agreement

| # | Item | Why deferred |
|---|---|---|
| D1 | Nested `IPC_CONTRACT` in `shared/ipc.ts:46-123`, with `GwHelperApi` (`:129-320`) and the preload generated from it | Channel names are not uniform (`accounts.list` maps to `listAccounts`; `legendaryArmory` to `'legendaryArmory:get'`), so deriving them would change channel strings. It touches about 40 files, including the preload sandbox. Do findings 7 and 18 instead. |
| D2 | Fold the 9 single-handler files (bank, fractals, killproof, legendary-armory, mastery-points, materials, minis, raids, wizards-vault) into one table | It moves 9 test files and the README layout. Revisit after finding 2. Taking `handle` as a parameter in all 21 `register*` functions has the same trade-off. |
| D3 | Use `matchesQueryWords` in `wallet.ts:40-48`, `minis.ts:92-95` and `achievements.ts:297-304` | **⚠ behaviour change**: accent folding, and multi-word queries no longer need to be contiguous. |
| D4 | Rename `AccountSummary` in `shared/achievements.ts:129-135` (it clashes with `shared/account.ts:17`) | Changes a public type name. |
| D5 | List-toggle helper for `dashboard.ts:43-50`, `dashboard-checklists.ts:45-52`, `achievements.ts:310-321`, `map-completion-maps.ts:287-292` | Each caller orders the list differently (append to end, keep in place, sort). |

---

## Look-alikes that should stay separate

- **`useAccountResource` vs `useIpcResource`.** One does per-account polling; the other serves app-wide data with push updates and actions.
- **`MiniTile` vs `ItemTile`.** The mini tile has a gold frame, a price line and a locked state.
- **Percentages.** `goal-progress.ts:46` rounds and returns 100 for an empty list. `map-completion-maps.ts:277` doesn't round and returns 0. `achievement-summary.tsx:3-5` (2 decimals) and `minis-page.tsx:166` (rounded) also differ on purpose.
- **Duration formatting.** `shared/characters.ts:167,185` and the renderer's `countdown`/`formatDuration`/`formatFightDuration` produce different outputs.
- **Weekly-gate math.** `nthWeeklyReset` vs `addWeeks` is deliberate (see `reset.ts:22-25`).
- **Daily vs today caches.** `daily-fractals-service.ts:30-32` keeps two separate caches, and the wizards vault `notAfter` takes the minimum of the daily and weekly resets. These are different reset semantics.
- **Services that always fetch.** The bank, materials and legendary-armory services don't use `force` or a cache, as the README documents. `withAccountResponseCache` already deduplicates their requests.
- **Error classes with extra fields.** `Gw2ApiError`, `DpsReportError`, `CharacterNotFoundError`, `AccountNotFoundError`.
- **Different banners and dialogs.** `search-popover-error` vs `LoadError`, and `search-palette.tsx` dialog handling vs `ConfirmDialog`.
- **Event-timer colours.** The per-event `hsl(var(--hue) …)` in `event-timers.css` is intentional, even though it bypasses the tokens.
- **`event-metas.ts`.** It holds 78 pre-encoded chat links and repeated `wikiPage` strings, which is wiki-sourced data.
- **Coincidental number match.** Kitty Golem species `19676` (`arcdps/boss-catalog.ts:148`) equals an item ID only by coincidence.
- **Provisioner caps.** `PROVISIONER_TRADES_PER_WEEK = 7` vs the ETA cap of 50 measure different things.
- **`item-details-resolver.ts`.** The on-disk item details resolver differs from the in-memory ID lookups.

---

## Test-fixture duplication (low priority)

| Duplicate | Locations | Proposal |
|---|---|---|
| Electron `ipcMain` mock plus an `invoke` helper | 14 of 16 `src/main/ipc/*.test.ts` (e.g. `register-wallet-handlers.test.ts:11-17`, `register-bank-handlers.test.ts:12-14,29`) | `src/main/test-ipc.ts` exporting `createIpcHarness()`, `electronMock` and `fakeAccountService(ids)`. `vi.mock` stays one line per file because it is hoisted. |
| Temp-directory setup/teardown for repository tests | 10 `*-repository.test.ts` (19 `mkdtemp` uses) | A shared `useTempDir()`. After finding 1, add `describeAccountRepositoryContract(factory)`. |
| `buildAchievement` / `buildEntry` | `shared/achievements.test.ts:18-40`, `shared/dragon-response-missions.test.ts:14-33,35-45` | `src/shared/achievements.test-fixtures.ts` |
| Evaluation-context factories | `legendary/derived/derived.test.ts:16-18`, `mounts/mounts.test.ts:20`, `trinket-model.test.ts:47`, `evaluate.test.ts:16` | `buildContext()` in `legendary/test-fixtures.ts` |

---

## Suggested commit order (one cluster per commit)

**Fixes first.** Each is its own commit, and each changes behaviour:
- B6: remove the dead CSS.
- B1–B3: fix the error mapping (or do it as part of finding 12).
- B4: User-Agent.
- B5: the `wikiPath` replace.

**Then the refactors:**
1. Finding 4: constants.
2. Finding 3: `shared/time.ts`.
3. Finding 7: schemas and types.
4. Finding 1: repositories.
5. Finding 2: handler helpers.
6. Finding 8: snapshot accessors.
7. Finding 9: filters.
8. Finding 6: CSS families.
9. Finding 5: page scaffold.
10. Finding 17, then finding 18.
11. Add snapshot tests for legendary ids and materials.
12. Findings 10 and 11: legendary data builders, one per commit.
13. Finding 16: cache helpers.
14. Finding 13: `fetchJson`.
15. Finding 12: `UserFacingError` (needs sign-off).
16. Finding 14: renderer hooks.
17. Finding 15: UI components. Verify each one visually with `npm run dev`.
18. Findings 19 and 20, as time allows.

Run `npm test` and `npm run typecheck` after every step. Stop if anything fails.

---

## Notes

- The **"Refactor rules" section of CLAUDE.md** says shared UI goes in `src/components/shared/` and logic in `src/lib/` (or `force-app/main/default/lwc/utils`). Neither exists in this repo; the real locations are `src/renderer/src/components/ui/` and `src/renderer/src/lib/`. This report uses the real locations. Update that section before starting.
- **Not every file was read end to end.** Some renderer CSS (`characters.css`, `achievements.css`, `combat-logs.css`, `search.css`, `settings.css`, `shell.css`, `event-timers.css`) was read only around grep hits. Most of `goal/*`, `settings/*-tab.tsx`, `session-context.tsx`, `sync-context.tsx`, `combat-log-list.tsx` and `event-timeline.tsx` were skipped. These files may contain more instances of findings 6, 15 and 19.
