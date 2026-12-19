---
id: 015
epic: Legendary goals coverage
type: feature
priority: Could
size: L
---
# WvW legendary armor goal (Triumphant Hero's)

**As a** legendary crafter who plays WvW
**I want** a goal page for the WvW legendary armor set
**So that** I can plan the competitive route instead of only the PvE sets

## Context
- Armor goals cover Obsidian and Perfected Envoy only (`shared/legendary/sets/index.ts`).
- WvW reward track progress is not available (`/v2/wvw/rewardtracks` is disabled per https://api.guildwars2.com/v2);
  WvW rank/team are exposed on `/v2/account` and `/v2/account/wvw` (field shape depends on the API schema version; verify) and wallet currencies (e.g. Memories of Battle, Skirmish claim
  tickets) via `/v2/account/wallet`.
- The armor model (weight, piece slots, priority set for shared materials) already exists.

## Acceptance criteria
- Given the set is defined, Then it appears under Legendary armor with weight switch and piece-slot grid.
- Given reward-track steps, Then they are **Mark done** steps with clear "the API can't see this" copy.
- Given currency requirements, Then wallet balances drive progress and the ETA uses weekly skirmish-ticket caps as a hard gate.
- Given the priority set setting, Then shared materials are allocated across three sets without double counting.

## Out of scope
- PvP (Glorious) armor (separate story).

## Dependencies / risks
- Many manual steps lower the "automatic" value; confirm demand first.

## Open questions for the PO
- Is WvW/PvP armor in demand among our users, or should weapons (014) go first?
