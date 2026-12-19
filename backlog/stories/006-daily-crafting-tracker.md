---
id: 006
epic: Daily & weekly routines
type: feature
priority: Should
size: S
---
# Daily time-gated crafting widget

**As a** legendary crafter
**I want** a Home widget listing today's time-gated crafts (e.g. Lump of Mithrillium, Charged Quartz Crystal) and which I've done
**So that** I never waste a day of time-gated materials my goals need

## Context
- `/v2/account/dailycrafting` (crafted today) and public `/v2/dailycrafting` (all ids) are unused in `gw2-client.ts`.
- Home widgets are data-driven (`src/shared/dashboard.ts`: `DASHBOARD_WIDGET_IDS` stores *hidden* ids, so a new widget
  shows by default) and use `useAccountResource` (`lib/use-account-resource.ts`).
- Several goal recipes consume time-gated materials; the shopping list (`shared/legendary/derived/shopping-list.ts`)
  could later flag them.

## Acceptance criteria
- Given the widget is visible, When Home loads, Then it lists each daily-craftable item with name, icon and done/not done for today.
- Given I crafted Charged Quartz Crystal today, Then that row is teal/done and the widget header shows e.g. "3 / 9 done".
- Given daily reset passes, Then the list clears (cache `notAfter` next daily reset; 5-minute TTL otherwise).
- Given the widget is hidden via Customize, Then no `/v2/account/dailycrafting` request is made.
- Given the endpoint fails, Then the widget shows the standard load-error with Retry.
- Clicking an item name opens its wiki page in the wiki panel.

## Out of scope
- Showing which character has the required crafting discipline (possible follow-up using `/v2/characters` crafting data already fetched).

## Dependencies / risks
- None beyond a new endpoint + schema.

## Open questions for the PO
- Should items a tracked goal needs be highlighted ("needed for Aurora")?
