---
id: 009
epic: Economy & inventory
type: improvement
priority: Should
size: M
---
# Value play-session loot and show gold per hour

**As a** gold-minded player and **as a** legendary crafter
**I want** a play session to value the items I gained at Trading Post / vendor prices and show gold per hour
**So that** I know which farms pay and can feed a real number into the legendary ETA calculator

## Context
- Play sessions record currency and item deltas (`src/shared/wallet-session.ts`, `src/shared/item-session.ts`,
  `components/wallet/session-changes.tsx`) but never price them.
- Pricing infrastructure already exists: `main/prices/item-price-service.ts`, and `shared/inventory-cleanup.ts` defines
  the 85% TP payout and account-bound handling (`ItemClassification.flags`).
- The ETA calculator asks for "gold per hour" (Calculator settings, `shared/legendary/eta/`); today that is a guess.
- Research: the Nexus FarmingTracker addon values farmed items by vendor, TP or custom price and reports profit per
  hour (https://raidcore.gg/gw2/addons/81).

## Acceptance criteria
- Given a finished session with item changes, When I open it, Then each item shows a unit value and total value, and the session shows: coin change, item value, total, and total per hour.
- Given a valuation mode selector (Instant sell after fees / Sell listing after fees / Vendor), When I switch it, Then values update; the choice is remembered.
- Given an account-bound or no-sell item, Then it is valued at vendor value (or 0) and marked as such.
- Given prices cannot be fetched, Then the session still shows currency/item deltas and says the value is unavailable.
- Given a finished session, When I click "Use as my gold per hour", Then the ETA calculator's gold-per-hour setting is set to that value (confirmation shown).
- Session list shows gold/hour per session so farms can be compared.

## Out of scope
- Real-time per-drop tracking (the API only updates every few minutes; DRF-style live tracking would need a new external host).
- Pricing account-bound materials by their "replacement cost".

## Dependencies / risks
- Prices are fetched at view time, not at session time; decide whether to snapshot prices when a session stops (recommended, so history doesn't drift).

## Open questions for the PO
- Snapshot prices at session stop, or always show current prices?
