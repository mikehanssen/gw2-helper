---
id: 016
epic: Legendary goals coverage
type: improvement
priority: Could
size: S
---
# Link Legendary Armory items to their goal pages

**As a** legendary crafter
**I want** missing items on the Legendary Armory page to link straight to their goal page
**So that** I go from "what am I missing" to "how do I get it" in one click

## Context
- `src/renderer/src/pages/legendary-armory-page.tsx` shows unlocked counts and wiki links but never navigates to goals.
- Goal definitions know their result item ids (trinket `itemIds`, armor `slot-item` ids in `shared/legendary/tracker-types.ts`).

## Acceptance criteria
- Given an armory item that a goal produces, Then the row shows "Plan" which opens that goal (and, for armor, the matching weight).
- Given an item without a goal, Then only the existing wiki link is shown.
- Given the goal's kind is hidden in Settings › Goals, Then the link is still shown and opening it works.
- Mapping item id → goal lives in `src/shared/legendary/` with a unit test that every goal's result items are mapped.

## Out of scope
- New goal definitions.

## Dependencies / risks
- None.

## Open questions for the PO
- Should partially unlocked items (e.g. 1 / 2 rings) also show "Plan"?
