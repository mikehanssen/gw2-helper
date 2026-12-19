---
id: 008
epic: Economy & inventory
type: feature
priority: Should
size: M
---
# Trading Post: my open orders and delivery box

**As a** gold-minded player
**I want** to see my current buy orders, sell listings and what's waiting in the delivery box, with a flag when I've been outbid or undercut
**So that** I can manage my orders without logging into the game or a website

## Context
- Only public `/v2/commerce/prices` is used today (`main/prices/item-price-service.ts`, legendary `price-service.ts`).
- Unused, key-scoped endpoints: `/v2/commerce/transactions/current/buys|sells`, `/v2/commerce/transactions/history/buys|sells`
  (last 90 days), `/v2/commerce/delivery`. The full-access key already includes `tradingpost` (`src/shared/permissions.ts`).
- Research: gw2efficiency offers a TP overview, delivery box, current transactions and transaction history
  (https://gw2efficiency.com/); gw2bltc focuses on market data and flipping lists (https://www.gw2bltc.com/).

## Acceptance criteria
- Given I open Trading Post, Then I see tabs "Buying", "Selling", "Delivery box".
- Given an open buy order whose price is below the current highest buy order, Then it is flagged "Outbid" with the gap in coin; likewise "Undercut" for sell listings above the lowest listing.
- Given coins or items are waiting in the delivery box, Then the tab shows a count badge and the total coin, and Home can show a small "Delivery box: 12 g 40 s waiting" line.
- Given I have no orders, Then each tab shows an empty state.
- Given the API fails, Then the mapped error is shown; order data is cached per account for 5 minutes (`force` on Refresh) and cleared on account removal.
- Item names open on the wiki panel; README documents the endpoints and caches.

## Out of scope
- Transaction history and profit analytics (follow-up).
- Price history charts (needs a third-party host such as gw2bltc; would require an allowlisted main-process fetch).

## Dependencies / risks
- API caches commerce data up to ~5 minutes; label times accordingly.

## Open questions for the PO
- Include a 90-day history tab in v1, or keep it a follow-up?
