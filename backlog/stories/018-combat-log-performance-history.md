---
id: 018
epic: Raids, fractals & combat logs
type: feature
priority: Could
size: M
---
# Personal performance history per boss from uploaded logs

**As a** raider
**I want** to see my DPS, kill time and deaths per boss over time from my uploaded logs
**So that** I can tell whether my rotation and the group are improving

## Context
- Uploads and encounter summaries are stored locally (`main/combat-logs/combat-log-repository.ts`: `uploads`,
  `summaries`), each summary has per-player `account`, `profession`, `targetDps`, `downs`, `deaths`, boons
  (`src/shared/combat-logs.ts`: `encounterSummarySchema`).
- A summary is saved only when a report is opened (`combat-log-service.ts` `getReport`), so most uploads have none yet.
- The list page only filters by boss name (`components/combat-logs/combat-log-list.tsx`).

## Acceptance criteria
- Given uploaded logs, When I open Combat logs › History and pick a boss, Then I see a table/sparkline of my target DPS, kill duration and success per attempt, newest first, with best and median.
- Given uploads without a stored summary, When History opens, Then summaries are fetched in the background with a bounded queue (reusing `serial-queue.ts`) and progress is shown.
- Given anonymised uploads, Then "my" row cannot be identified; those logs are excluded with a note explaining why.
- Given a filter by profession / CM / success only, Then the history narrows.
- Given dps.report is unreachable, Then history renders from stored summaries and says some logs are missing.

## Out of scope
- Benchmarks against other players (third-party sites such as GW2 Wingman).
- Parsing `.zevtc` locally with Elite Insights.

## Dependencies / risks
- "Me" is matched by the active account name; works only for logs recorded by or including that account.
- DRY_AUDIT bug B1 style issues: make sure any new error type is mapped in `to-ipc-result.ts`.

## Open questions for the PO
- Should history be per account (active account) or across all saved accounts?
