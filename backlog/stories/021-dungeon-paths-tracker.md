---
id: 021
epic: Raids, fractals & combat logs
type: feature
priority: Could
size: S
---
# Daily dungeon paths tracker

**As a** legendary crafter working on Endless Summer
**I want** to see which dungeon paths I've completed today
**So that** I can progress Dungeon Delving / Tales of Dungeon Delving without guessing

## Context
- `/v2/account/dungeons` (paths completed since daily reset) and public `/v2/dungeons` are unused.
- The Endless Summer trinket already has a "Tales of Dungeon Delving" step (`shared/legendary/trinkets/endless-summer.ts`,
  `trinket-ids.ts: talesOfDungeonDelving`), so players following that goal need this data.
- Research: gw2efficiency lists Dungeons under Instances (https://gw2efficiency.com/).

## Acceptance criteria
- Given a Home widget "Dungeons today", Then it lists each dungeon with its paths and done/not done today.
- Given daily reset passes, Then marks clear (`notAfter` next daily reset).
- Given the Endless Summer goal step, Then it links to this widget/page.
- Given the endpoint fails, Then the standard load error with Retry appears; the widget can be hidden via Customize.

## Out of scope
- Dungeon currency (Tales) totals beyond the existing wallet.

## Dependencies / risks
- None.

## Open questions for the PO
- Home widget only, or also a section on the Endless Summer goal page?
