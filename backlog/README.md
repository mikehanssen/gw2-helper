# GW Helper backlog

Feature and improvement backlog written 2026-12-19. Product context, personas and the assessment are in
[`00-product-understanding.md`](00-product-understanding.md); one file per story in [`stories/`](stories/).

Priorities use MoSCoW; sizes are relative (S ≈ a day or two, M ≈ a few days, L ≈ a week+, nothing larger than L).
Every story's definition of done includes `npm test` + `npm run typecheck` green and `README.md` updated for the screen.

## Stories

Implemented on 2026-12-19: 002, 003, 004, 005, 009 and 010 (marked ✅). Deviations from the stories: reminders
only fire while the app runs (no tray icon); offline mode does not show goal pages, which have no saved snapshot.

| ID | Title | Epic | Type | Priority | Size | Value / effort rationale |
|---|---|---|---|---|---|---|
| [001](stories/001-surface-inventory-cleanup.md) | Make the Inventory cleanup page reachable | Economy & inventory | improvement | Must | S | Fully built page + backend is unreachable; one route and nav entry unlock it |
| ✅ [002](stories/002-offline-tolerant-startup.md) | Keep me signed in and show last-known data when offline | Reliability & multi-account | improvement | Must | M | Today any offline launch forgets the account and locks the user out |
| ✅ [003](stories/003-quick-account-switcher.md) | Switch accounts from the sidebar in one click | Reliability & multi-account | improvement | Must | S | Removes a 3-click detour through Settings for every multi-account session |
| ✅ [004](stories/004-event-reminders.md) | Desktop reminders for chosen world bosses and metas | Daily & weekly routines | feature | Must | M | Timers exist but nothing alerts; shared schedule makes main-side scheduling cheap |
| ✅ [005](stories/005-world-boss-and-meta-chest-completion.md) | Show world bosses and meta chests looted today | Daily & weekly routines | feature | Should | M | Two unused endpoints turn the timer into a "still worth going" list; needs an id mapping |
| [006](stories/006-daily-crafting-tracker.md) | Daily time-gated crafting widget | Daily & weekly routines | feature | Should | S | One endpoint + one widget; protects time-gated materials legendary goals need |
| [007](stories/007-wizards-vault-shop-tracker.md) | Wizard's Vault reward shop and Astral Acclaim planning | Daily & weekly routines | feature | Should | M | Completes the WV feature (objectives → spending) with one unused endpoint |
| [008](stories/008-trading-post-orders-and-delivery.md) | Trading Post: my open orders and delivery box | Economy & inventory | feature | Should | M | Permission already granted; outbid/undercut flags are high daily value for traders |
| ✅ [009](stories/009-play-session-loot-value.md) | Value play-session loot and show gold per hour | Economy & inventory | improvement | Should | M | Reuses existing price service; feeds a real gold/hour into the ETA calculator |
| ✅ [010](stories/010-achievement-hunting-view.md) | "Almost done" achievement hunting view | Goals & progression | improvement | Should | M | Data already loaded; pure shared logic + view, frequently requested by players |
| [011](stories/011-cross-account-daily-overview.md) | All-accounts overview of dailies and weeklies | Reliability & multi-account | feature | Should | L | Core multi-account need; reuses per-account services but needs fan-out + rate limiting |
| [012](stories/012-cross-account-item-search.md) | Item search across all saved accounts | Reliability & multi-account | feature | Could | M | Useful for alts; builds on 011's fan-out |
| [013](stories/013-legendary-back-item-goal.md) | Legendary back item goals (start with Ad Infinitum) | Legendary goals coverage | feature | Should | L | New goal kind; extends the app's core strength to a visible gap in the Armory |
| [014](stories/014-legendary-weapon-goal-pilot.md) | Legendary weapons: goal kind plus one pilot weapon | Legendary goals coverage | feature | Could | L | Biggest coverage gap, but large data effort; pilot de-risks the model |
| [015](stories/015-wvw-legendary-armor-goal.md) | WvW legendary armor goal (Triumphant Hero's) | Legendary goals coverage | feature | Could | L | Reuses armor model; many manual steps lower automation value |
| [016](stories/016-armory-to-goal-links.md) | Link Legendary Armory items to their goal pages | Legendary goals coverage | improvement | Could | S | Small navigation win between two existing screens |
| [017](stories/017-shopping-list-export.md) | Copy the shopping list as text | Legendary goals coverage | improvement | Could | S | Tiny effort with existing copy helper; handy for farming/spreadsheets |
| [018](stories/018-combat-log-performance-history.md) | Personal performance history per boss | Raids, fractals & combat logs | feature | Could | M | Summaries already stored; needs background summary fetch |
| [019](stories/019-homestead-tracker.md) | Homestead decorations and glyphs tracker | Collections | feature | Could | M | New content area with no coverage; Minis page is the pattern |
| [020](stories/020-unlock-collections-overview.md) | Unlock collections overview | Collections | feature | Could | M | Broad casual appeal; many endpoints, load lazily |
| [021](stories/021-dungeon-paths-tracker.md) | Daily dungeon paths tracker | Raids, fractals & combat logs | feature | Could | S | One endpoint; supports the existing Endless Summer goal |

### Suggested build order

001 → 003 → 002 → 004 → 009 → 005 → 006 → 010 → 007 → 008 → 011 → 013, then Could items by demand.
005 and 004 share the event schedule and should be built back to back; 012 after 011; 016 after any new goal kind.

### Considered and not written (for now)

- PvP / WvW stats pages (`/v2/pvp/*`, `/v2/wvw/*`): low fit with the app's goal/routine focus; revisit on demand.
- Guild features (`/v2/guild/:id/*`, stash, treasury, upgrades): needs guild leader permissions and a different persona.
- Trading Post price history / flipping: needs a third-party host (e.g. gw2bltc) via an allowlisted main-process fetch; out of focus.
- Tray icon / background reminders while closed: raised as an open question in 004.

## Research sources

- gw2efficiency feature areas (tasks, account sections incl. homestead, collections, Trading Post delivery box and transactions, crafting legendaries/precursors, instances): https://gw2efficiency.com/
- GW2 API v2 endpoint list (unused endpoints, disabled ones such as `wvw/rewardtracks`): https://api.guildwars2.com/v2
- GW2 Assistant (iOS) – boss timer reminders via push notifications; review requests toggleable boss notifications and achievement sorting: https://apps.apple.com/us/app/gw2-assistant/id1206531672
- Nexus FarmingTracker addon – loot valuation by vendor/TP/custom price, profit per hour, session history: https://raidcore.gg/gw2/addons/81
- gw2bltc – Trading Post market data and flipping lists: https://www.gw2bltc.com/
- killproof.me – LI/LD/UFE tracking from registered API keys: https://killproof.me/
- GW2 wiki event timers (no reminders built in): https://wiki.guildwars2.com/wiki/Event_timers
