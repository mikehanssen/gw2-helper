---
id: 005
epic: Daily & weekly routines
type: feature
priority: Should
size: M
---
# Show which world bosses and meta chests I've already looted today

**As a** casual player and **as a** multi-account player
**I want** World bosses and Home to mark the bosses and meta chests I have already looted since daily reset
**So that** I only go to events that still give me loot

## Context
- The API exposes `/v2/account/worldbosses` (world boss chests looted today) and `/v2/account/mapchests` (Hero's Choice
  meta chests looted today), both resetting at daily reset (00:00 UTC). Neither is in `src/main/gw2/gw2-client.ts`.
- `src/shared/event-timers/event-metas.ts` segments carry `name`, `wikiPage` and `chatLink` but no API id, so a mapping
  table (segment → world boss id / map chest id) is needed and must be verified against the live API (as done for
  `gw2-ids.ts`).
- The full-access key already includes the required `progression` scope (`src/shared/permissions.ts`).
- Research: gw2efficiency lists daily tasks and world-boss timers as top-level areas (https://gw2efficiency.com/).

## Acceptance criteria
- Given I looted Shadow Behemoth today, When I open World bosses, Then its segments show a "done" check and are visually de-emphasised.
- Given the "Hide done" toggle is on, Then looted bosses/metas are hidden from the timeline and the top-bar "Next boss" skips them.
- Given daily reset passes, When the data refreshes, Then all marks clear (cache uses `notAfter` = next daily reset).
- Given a Home widget "World bosses today" is visible, Then it shows looted / total for world bosses and meta chests and can be hidden via Customize.
- Given the endpoint fails, Then the timeline still renders without done marks and shows a small "couldn't load today's loot" note.
- Data is cached per account for 5 minutes via `createTtlCache`, `clear(accountId)` is wired in `onRemoved`, README updated.

## Out of scope
- Events that have no API completion flag (they stay timer-only).
- Notifications (story 004).

## Dependencies / risks
- Mapping table maintenance when ArenaNet adds metas; unknown ids must not break rendering.

## Open questions for the PO
- Should "done" events also suppress reminders from story 004? (Proposed: yes, configurable.)
