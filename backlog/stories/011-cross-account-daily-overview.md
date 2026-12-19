---
id: 011
epic: Reliability & multi-account
type: feature
priority: Should
size: L
---
# All-accounts overview of dailies and weeklies

**As a** multi-account player
**I want** one screen showing, for every saved account, today's and this week's progress (Wizard's Vault, fractals, raids)
**So that** I can see which account still needs what without switching back and forth

## Context
- Every per-account service takes an `accountId` and is cached per account (`createTtlCache`, `withAccountResponseCache`),
  but the renderer can only show the active account (`session/session-context.tsx`).
- Services reused: `main/wizards-vault/wizards-vault-service.ts`, `main/fractals/daily-fractals-service.ts`,
  `main/raids/weekly-raids-service.ts`; world bosses once story 005 exists.
- Keys stay in main: a new main-side aggregator iterates saved accounts and returns only summaries.

## Acceptance criteria
- Given 2+ saved accounts, When I open "All accounts", Then a table shows one row per account with: WV daily x/y, WV weekly x/y, daily fractals done, raid bosses cleared this week.
- Given an account's key fails (revoked/permission), Then only that row shows an error badge; other rows still load.
- Given I click a row's cell, Then the app switches to that account and opens the relevant screen (Home / World bosses).
- Given Refresh, Then all accounts are refetched with bounded concurrency (e.g. 2 accounts at a time) to stay within GW2 API rate limits.
- Given a single saved account, Then the entry is hidden from the sidebar.
- No API key or full account data crosses IPC; only the summary DTO defined in `src/shared/`.

## Out of scope
- Cross-account item search (story 012).
- Editing manual checklists (Pact agents, Provisioner) of other accounts.

## Dependencies / risks
- Story 003 (switcher) for the click-through.
- Rate limiting: N accounts × 4 endpoints per refresh; reuse caches and avoid polling non-active accounts more than every 5 minutes.
- Accounts not logged in this session: their keys were not re-verified at login.

## Open questions for the PO
- Is it acceptable to read inactive accounts without the per-login re-verification, or must the overview verify each key first?
- Which columns matter most (max ~6)?
