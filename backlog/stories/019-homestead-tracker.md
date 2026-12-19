---
id: 019
epic: Collections
type: feature
priority: Could
size: M
---
# Homestead decorations and glyphs tracker

**As a** casual / returning player
**I want** to see which homestead decorations, glyphs and nodes I have unlocked and which are missing
**So that** I can collect what's left and know what to craft

## Context
- No homestead or home-instance code exists (no `homestead`/`home/` in `src/main` or `src/shared`).
- Available endpoints: `/v2/account/homestead/decorations` (counts), `/v2/account/homestead/glyphs`, `/v2/account/home/nodes`,
  `/v2/account/home/cats` plus public `/v2/homestead/decorations`, `/v2/homestead/decorations/categories`,
  `/v2/homestead/glyphs`, `/v2/home/nodes` (https://api.guildwars2.com/v2).
- Research: gw2efficiency lists Homestead as an Account section (https://gw2efficiency.com/).
- The Miniatures page (`pages/minis-page.tsx`) is a ready pattern: filter, owned/missing, grouped.

## Acceptance criteria
- Given I open Homestead, Then tabs show Decorations (by category, owned count), Glyphs and Nodes with owned/missing.
- Given filters (name, owned/missing), Then the list narrows.
- Given nothing is unlocked (e.g. no Janthir Wilds), Then an empty state explains the expansion requirement.
- Definitions cached for 24 hours (`loadOnce`/TTL), account data 5 minutes, cleared on account removal.
- Names open on the wiki panel.

## Out of scope
- Decoration crafting cost calculations.

## Dependencies / risks
- Decoration catalog is large; reuse paged fetching (`getPaged`).

## Open questions for the PO
- Priority vs other collections (story 020)?
