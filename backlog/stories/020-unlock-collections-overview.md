---
id: 020
epic: Collections
type: feature
priority: Could
size: M
---
# Unlock collections overview

**As a** casual / returning player
**I want** a single page with my unlock counts per collection (mount skins, gliders, outfits, novelties, finishers, mail carriers, jade bots, skiffs, dyes)
**So that** I can see my collection progress and drill into what's missing

## Context
- Only miniatures are tracked (`main/minis/`, `pages/minis-page.tsx`). Skins are fetched only for character equipment (`getSkins`).
- Endpoints available to full-access keys: `/v2/account/dyes|gliders|outfits|novelties|finishers|mailcarriers|jadebots|skiffs|mounts/skins` with public definitions (https://api.guildwars2.com/v2).
- Research: gw2efficiency has a whole Collections area (wardrobe, mounts, dyes, mail carriers, outfits, finishers, gliders, novelties, skiffs, emotes, jade bots) (https://gw2efficiency.com/).

## Acceptance criteria
- Given I open Collections, Then each collection shows owned / total and a progress bar.
- Given I open a collection, Then I see a filterable owned/missing grid (icon, name, wiki link).
- Given one endpoint fails, Then only that collection shows an error.
- Definitions cached 24 hours, account unlocks 5 minutes, both refreshable.

## Out of scope
- Wardrobe (weapon/armor skins): too large for v1; separate story.
- Gem store prices for unlocks (as Miniatures does) – follow-up.

## Dependencies / risks
- Many endpoints in one page: load lazily per collection to keep API calls down.

## Open questions for the PO
- Which collections matter most if we ship incrementally?
