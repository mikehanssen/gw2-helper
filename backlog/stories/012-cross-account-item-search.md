---
id: 012
epic: Reliability & multi-account
type: feature
priority: Could
size: M
---
# Item search across all saved accounts

**As a** multi-account player
**I want** ⌘K item search to optionally include all my accounts
**So that** I can find which account holds the item or material I need

## Context
- Item search (`components/search/use-search.ts`, `use-inventory-index.ts`) uses the active account's index
  (`main/inventory/inventory-service.ts`, cached in `<userData>/inventory-cache.json` for 15 minutes).
- The index is per account already, so this is a scope switch plus a main-side merge.

## Acceptance criteria
- Given 2+ accounts, When I toggle "All accounts" in the search palette, Then results group counts per account and location (e.g. `example-alt.2222 › Bank: 250`).
- Given an account's index is older than 15 minutes, Then it is refreshed in the background and the results show "updating…".
- Given one account fails, Then results for the others still show, with a note for the failed one.
- The toggle state is remembered (per app, renderer storage).
- No keys or raw inventories of non-active accounts are sent to the renderer beyond the matched entries.

## Out of scope
- Moving items between accounts (impossible via API).

## Dependencies / risks
- Shares the fan-out/rate-limit approach of story 011; build after it.

## Open questions for the PO
- Should the default scope be "All accounts" when more than one exists?
