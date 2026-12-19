---
id: 010
epic: Goals & progression
type: improvement
priority: Should
size: M
---
# "Almost done" achievement hunting view

**As a** casual / returning player
**I want** a list of my achievements closest to completion across all categories
**So that** I can pick up easy Achievement Points and rewards without browsing ~7,000 entries

## Context
- `src/renderer/src/pages/achievements-page.tsx` supports search and an "All / Open" filter per category only; no cross-category sort by progress.
- Progress (`current` / `max`, bits, tiers) is already loaded from `/v2/account/achievements`, and the full catalog is cached on disk (`main/achievements/achievement-catalog-repository.ts`), so this is renderer + shared logic only.
- Research: a GW2 Assistant review explicitly asks for achievement sorting (https://apps.apple.com/us/app/gw2-assistant/id1206531672); gw2efficiency has an achievements section under Account (https://gw2efficiency.com/).

## Acceptance criteria
- Given I open Achievements › "Almost done", Then I see started but unfinished achievements sorted by percentage complete (ties: fewest remaining steps).
- Given filters, When I choose "Gives AP", "Has item reward", a group (e.g. Heart of Thorns) or "Hide repeatable / daily", Then the list narrows accordingly.
- Given a row, When I click the star, Then it is tracked (existing 50 limit and message apply).
- Given a row, Then it shows remaining work ("2 / 3 objectives", "450 / 500") and the next tier's AP.
- Given nothing is in progress, Then an empty state suggests browsing categories.
- Sorting/filtering lives in `src/shared/achievements.ts` with unit tests.

## Out of scope
- Difficulty estimation or guides beyond the existing wiki link.

## Dependencies / risks
- Some achievements report no `max`; they should be excluded or sorted last.

## Open questions for the PO
- Should "almost done" also become a Home widget (top 5)?
