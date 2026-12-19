---
id: 007
epic: Daily & weekly routines
type: feature
priority: Should
size: M
---
# Wizard's Vault reward shop with purchase limits and Astral Acclaim planning

**As a** casual player
**I want** to see the Wizard's Vault rewards with how many I've bought, what's left this season and whether my Astral Acclaim covers what I want
**So that** I spend Astral Acclaim on the right rewards before the season ends

## Context
- `src/main/wizards-vault/wizards-vault-service.ts` reads only `/v2/account/wizardsvault/daily|weekly|special`.
- `/v2/account/wizardsvault/listings` (per-listing purchased count and limit) and public `/v2/wizardsvault/listings`
  are unused. Astral Acclaim balance is in the wallet (`/v2/account/wallet`, already fetched by `main/wallet/`).
- Home already shows "Astral Acclaim earned vs available" (`components/dashboard/wizards-vault-card.tsx`).

## Acceptance criteria
- Given I open Wizard's Vault rewards, Then each listing shows item, cost, purchased / limit and type (featured, normal, legacy).
- Given I star listings as "want", Then a summary shows total Astral Acclaim needed vs my current balance plus what's still earnable this week/season.
- Given a listing is sold out for me, Then it is marked done and can be hidden with a filter.
- Given I search by name, Then the list filters (reusing `FilterField`).
- Given the endpoint fails, Then the page shows the mapped error with Retry; wishlist stars are persisted per account and deleted on account removal.

## Out of scope
- Buying rewards (API is read-only).
- Historical seasons.

## Dependencies / risks
- Season boundaries come from the API (`/v2/account/wizardsvault/special` season data); verify they are exposed, otherwise show "this season" without an end date.

## Open questions for the PO
- Separate page, or a tab on a new "Wizard's Vault" page alongside the existing Home widget?
