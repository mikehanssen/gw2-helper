---
id: 013
epic: Legendary goals coverage
type: feature
priority: Should
size: L
---
# Legendary back item goals (start with Ad Infinitum)

**As a** raider / fractal player working towards legendaries
**I want** a goal page for a legendary back item, starting with Ad Infinitum
**So that** I can plan it with the same next-step, shopping-list and ETA tools as armor and trinkets

## Context
- Goals are declarative data (`src/shared/legendary/`), but `LegendaryGoal['kind']` is only `armor | trinket | mount`
  (`renderer/src/navigation/goal-visibility.ts`: `GOAL_KINDS`).
- The Legendary Armory page already groups back items (`pages/legendary-armory-page.tsx`), so players see the gap.
- Ad Infinitum fits existing check kinds (achievement collections, materials, crafting, wallet currencies such as
  fractal relics) in `shared/legendary/check-builders.ts`; ETA rates for fractal currencies may need adding to
  `shared/legendary/eta/catalog.ts`.

## Acceptance criteria
- Given the goal is defined, Then a "Legendary back items" sidebar group shows it, its visibility can be toggled in Settings › Goals, and Home includes it once started.
- Given my account progress, When I open Ad Infinitum, Then phases, steps, "Do this next", shopping list and time remaining render like other goals.
- Given I already own it in the Legendary Armory, Then the goal shows complete.
- Given steps the API cannot see, Then they have **Mark done**.
- GW2 ids verified against the live API and stored in an ids file; definition snapshot test updated.
- README "Legendary goals" section lists the new kind.

## Out of scope
- The other back items (The Ascension, Warbringer, …): one story each, data only once the kind exists.

## Dependencies / risks
- Adding a goal kind touches tracker types, sidebar, goal visibility, Home filtering and the ETA catalog: medium blast radius; covered by snapshot tests.

## Open questions for the PO
- Which back item first: Ad Infinitum (fractals) or a cheaper/more popular one?
