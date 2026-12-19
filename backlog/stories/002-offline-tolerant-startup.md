---
id: 002
epic: Reliability & multi-account
type: improvement
priority: Must
size: M
---
# Keep me signed in and show last-known data when the GW2 API is unreachable

**As a** any player (especially the legendary crafter checking plans while the API or network is down)
**I want** the app to open on my account with cached data when it cannot reach the GW2 API
**So that** a network blip or API outage does not log me out or hide my plans and notes

## Context
- On launch, `src/renderer/src/session/session-context.tsx` (`restore`) calls `accounts.login`; on **any** error it runs
  `clearRememberedAccountId()` (comment: "The key may have been revoked"). Offline, the user lands on the login page
  and the remembered account is forgotten.
- `src/main/accounts/account-service.ts` `login` always calls `/v2/tokeninfo` and `/v2/account`, so the login page
  cannot get in either.
- `src/main/http/fetch-json.ts` already distinguishes "host cannot be reached" from HTTP errors, so main can tell
  "offline" apart from "key revoked" (401/403 / missing permissions).
- Data that already survives restarts: achievement catalog, inventory index, item details, notes, tracker state,
  progress history (last daily snapshot), combat-log summaries. Goal pages could render from the last history snapshot.
- The GW2 API has periodic outages (e.g. during patches), when players most want to plan.

## Acceptance criteria
- Given a remembered account and no network, When I launch the app, Then I am taken into that account in an "Offline" state and the remembered account is **not** cleared.
- Given the key was revoked (API answers 401/403 or permissions are missing), When I launch, Then I am sent to the login page with a clear message and the remembered account is cleared (current behaviour).
- Given I am offline, When I open a screen that has persisted data (achievements, item search, notes, goal pages from the last progress snapshot), Then that data is shown with a visible "Offline – data from <time>" banner.
- Given I am offline, When I open a screen with no persisted data, Then I see an offline empty state with a Retry button instead of a generic error.
- Given I come back online, When I press Retry (or the 5-minute poll succeeds), Then the account is re-verified, the banner disappears and live data loads.
- Given I am offline, When I try a write that needs the API (e.g. add account), Then it is refused with an offline message.

## Out of scope
- Persisting every API response to disk (follow-up per screen if needed).
- Background sync while the app is closed.

## Dependencies / risks
- Security: an offline session must never skip verification once online; keys still stay in main.
- Goal pages need the last full snapshot; today `progress-history.json` keeps a *trimmed* daily snapshot. Check whether it is enough or whether the last full snapshot must be persisted (new `createJsonFileStore` file, per account, deleted on removal).

## Open questions for the PO
- How old may offline data be before we hide it (e.g. 7 days)?
- Should the user be able to start the app offline for an account they have never opened on this machine? (Proposed: no.)
