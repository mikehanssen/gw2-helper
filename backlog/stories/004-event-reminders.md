---
id: 004
epic: Daily & weekly routines
type: feature
priority: Must
size: M
---
# Desktop reminders for chosen world bosses and metas

**As a** casual / returning player
**I want** a desktop notification a few minutes before the world bosses and metas I care about
**So that** I don't miss them while playing something else or alt-tabbed

## Context
- The World bosses page (`src/renderer/src/pages/event-timers-page.tsx`, `components/event-timers/event-timeline.tsx`)
  and the top-bar "Next boss" (`components/shell/next-world-boss.tsx`) only show countdowns.
- There is no notification code at all (no `Notification` in `src/main` or `src/renderer`).
- The schedule is pure, shared data (`src/shared/event-timers/event-schedule.ts`, `event-metas.ts`) so main can compute
  upcoming occurrences without the renderer, which is needed when the window is minimised or hidden.
- Research: the GW2 Assistant mobile app offers a per-event reminder via push notification, and its reviews ask for
  toggleable world boss notifications (https://apps.apple.com/us/app/gw2-assistant/id1206531672). The wiki timer
  (https://wiki.guildwars2.com/wiki/Event_timers) has no reminders, which is why players use separate tools.

## Acceptance criteria
- Given the World bosses timeline, When I click a bell on an event segment (e.g. "Tequatl the Sunless"), Then that event is marked as "remind me" and the bell stays highlighted after a restart.
- Given a reminded event starts in N minutes (default 5, configurable 1–30 in Settings), When that moment arrives and the app is running (even minimised), Then the OS shows a notification with the event name, map and start time.
- Given I click the notification, Then the app comes to the front on the World bosses page and the event's waypoint chat link is copied to the clipboard (with a toast saying so).
- Given I turn "Event reminders" off in Settings, Then no notifications are shown, but my bell choices are kept.
- Given the OS denies notifications, When I enable reminders, Then Settings explains how to allow them for GW Helper.
- Reminders are app-wide (not per account) and stored via `createJsonFileStore` in a new file documented in the README.

## Out of scope
- Reminders while the app is closed (no background service / tray for now).
- Daily reset and weekly reset reminders (easy follow-up reusing the same scheduler).

## Dependencies / risks
- Builds are unsigned: verify notifications on macOS (unsigned app permission prompt) and Windows (needs AppUserModelId from `electron-builder.yml` `appId`).
- No new external host; clipboard write happens in main or via the existing copy helper.

## Open questions for the PO
- Should we add a tray icon so reminders keep working when the window is closed? (Separate story if yes.)
- Default list of reminded events for new users: none, or the hard world bosses?
