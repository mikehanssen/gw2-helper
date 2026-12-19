---
id: 003
epic: Reliability & multi-account
type: improvement
priority: Must
size: S
---
# Switch accounts from the sidebar in one click

**As a** multi-account player
**I want** to switch the active account from the account card in the sidebar
**So that** I can run through dailies on each account without detouring through Settings

## Context
- `src/renderer/src/components/shell/account-card.tsx` only navigates to Settings › Accounts.
- Switching lives in `src/renderer/src/components/settings/account-settings-card.tsx` (`switchTo`, "Switch to" button):
  3 clicks plus a page change, and you lose the screen you were on.
- `useAccountResource` already drops stale answers after an account switch (`lib/use-account-resource.ts`), so data
  safety is handled.

## Acceptance criteria
- Given 2+ saved accounts, When I click the sidebar account card, Then a menu lists every saved account with its initials, name and sync status, the active one marked.
- Given the menu is open, When I pick another account, Then the app logs into it and **stays on the current route** (falling back to Home if the route is goal- or character-specific and not valid for the new account).
- Given the login for the chosen account fails (revoked key / offline), When I pick it, Then I stay on the current account and see the mapped error message.
- Given the menu is open, Then it also offers "Manage accounts…" (Settings › Accounts) and "Add account".
- The menu is keyboard accessible (arrow keys, Enter, Escape) and has an accessible name.
- Given only one saved account, When I click the card, Then the current behaviour (open Settings › Accounts) is kept or the menu shows only management actions.

## Out of scope
- Viewing several accounts at once (story 011).
- A global keyboard shortcut per account (possible follow-up).

## Dependencies / risks
- Story 002's offline state should be respected by the menu once both exist.

## Open questions for the PO
- Keep the current route on switch, or always go Home?
