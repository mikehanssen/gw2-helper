---
id: 001
epic: Economy & inventory
type: improvement
priority: Must
size: S
---
# Make the Inventory cleanup page reachable

**As a** gold-minded player
**I want** to open the Inventory cleanup page from the sidebar
**So that** I can turn bag and bank clutter into gold and space without checking every item by hand

## Context
The feature is fully built but cannot be opened:
- Page: `src/renderer/src/pages/inventory-cleanup-page.tsx` (exports `InventoryCleanupPage`, groups sell / salvage / consume).
- Domain logic: `src/shared/inventory-cleanup.ts` (TP payout 85%, 1 g salvage-vs-sell threshold).
- Backend: `src/main/inventory/inventory-cleanup-service.ts`, wired in `src/main/index.ts` (`createInventoryCleanupService`),
  IPC `inventory:cleanup`, preload `inventory.getCleanupPlan`.
- Missing: no `Route` in `navigation/routes.ts`, no `case` in `components/shell/app-shell.tsx`, no entry in
  `navigation/nav-config.ts`, not mentioned in `README.md`.
This is the cheapest value in the backlog: one route, one nav item, one README section.

## Acceptance criteria
- Given I am signed in, When I look at the sidebar's Account group, Then I see "Inventory cleanup" and clicking it opens the page.
- Given the inventory index and prices load, When the page opens, Then suggestions are grouped (Sell / Salvage / Consume) with a total estimated value per group and the time the index was fetched.
- Given my bags and bank hold nothing to suggest, When the page loads, Then an empty state explains that there is nothing to clean up.
- Given Trading Post prices cannot be fetched, When the page loads, Then a non-blocking error is shown and no raw upstream error text appears.
- Given I press Refresh, When the inventory is reloaded, Then the plan updates and the "fetched" time changes.
- `README.md` documents the screen (endpoints, cache lifetime, that no file is written beyond the existing inventory/item caches).

## Out of scope
- Changing the classification rules or thresholds.
- Acting on items in-game (the API is read-only).

## Dependencies / risks
- The page has never been exercised by users; expect a round of manual QA in `npm run dev` (no `.tsx` tests run).

## Open questions for the PO
- Sidebar placement: Account group (next to Bank) or a link from the Bank page header?
- Should the suggestion thresholds (1 g) be user-configurable later?
