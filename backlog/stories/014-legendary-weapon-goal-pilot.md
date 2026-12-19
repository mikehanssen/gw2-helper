---
id: 014
epic: Legendary goals coverage
type: feature
priority: Could
size: L
---
# Legendary weapons: goal kind plus one pilot weapon

**As a** legendary crafter
**I want** to plan one legendary weapon in GW Helper
**So that** the app covers the most common legendary goal players have

## Context
- No weapon goals exist (`shared/legendary/sets|trinkets|mounts` only). The Legendary Armory page lists weapons, and
  ⌘K item search shows ownership, but nothing plans them.
- Weapons differ by generation (precursor collections, gift recipes, Mystic Forge); a pilot proves the model before
  committing to dozens of definitions.
- Research: gw2efficiency has dedicated "Legendaries" and "Precursors" crafting tools (https://gw2efficiency.com/).

## Acceptance criteria
- Given a new `weapon` goal kind, Then a "Legendary weapons" sidebar group appears (toggle in Settings › Goals).
- Given the pilot weapon definition, When I open it, Then precursor, gifts and final Mystic Forge recipe render as phases with checks and a shopping list.
- Given the precursor or the weapon is already owned/unlocked, Then the corresponding phases are complete.
- Shared gifts (e.g. Gift of Mastery components) reuse existing builders (`trinkets/shared-gifts.ts`) where they overlap.
- Snapshot tests cover the new definition; ids verified against the live API.

## Out of scope
- All other weapons (follow-up data stories once the pilot is accepted).
- Aquatic weapons.

## Dependencies / risks
- Material allocation between goals (`shared/legendary/eta/allocate.ts`) must include the new kind so stock isn't double counted.

## Open questions for the PO
- Which generation and weapon as pilot? (Proposed: a Gen 3 weapon, simplest recipe.)
