---
id: 017
epic: Legendary goals coverage
type: improvement
priority: Could
size: S
---
# Copy the shopping list as text

**As a** legendary crafter
**I want** to copy a goal's shopping list (missing materials and amounts, optional prices)
**So that** I can paste it into a note, a guild chat, or a spreadsheet while farming

## Context
- `src/renderer/src/components/goal/shopping-list.tsx` has views (Missing / All / Both sets) and TP pricing, but no export.
- A copy helper already exists (`renderer/src/lib/use-copy-to-clipboard.ts`, `components/ui/copy-button.tsx`).

## Acceptance criteria
- Given the shopping list view, When I click "Copy", Then the current view is copied as plain text, one line per material: `250 × Glob of Ectoplasm`.
- Given TP pricing is on, Then each line and a total include gold values.
- Given the "Copy as table" option, Then the text is tab-separated so it pastes into spreadsheets as columns.
- Given the list is empty (all done), Then Copy is disabled with a tooltip.
- A confirmation toast/state appears after copying.
- Formatting lives in `src/shared/legendary/derived/` with unit tests.

## Out of scope
- Writing files (would need a main-process save dialog; follow-up if requested).

## Dependencies / risks
- None.

## Open questions for the PO
- Include chat links (`[&AgH…]`) per item so they can be pasted in-game?
