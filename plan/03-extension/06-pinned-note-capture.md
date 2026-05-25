# Pinned Note Capture

## Status

Completed

## Goal

Restore pinned element note capture using the old modifier-click, anchor, highlight, and pin overlay behavior.

## Dependencies

- Extension model migration
- Human API client or local draft flow
- Copy extension shell

## Scope

- Adapt old anchor helpers to `@agent-qa/core` anchor types.
- Adapt content script modifier-click flow.
- Render highlight while modifier is held.
- Create pinned notes from selected elements.
- Render pins for matched notes.
- Preserve duplicate-prevention behavior where feasible.

## Out Of Scope

- Re-anchor.
- Full context capture beyond cheap metadata.

## Acceptance Criteria

- Reviewer can modifier-click an element and save a pinned note.
- Pin appears for matched element.
- Sidebar includes pinned note.
- Unmatched notes remain visible without misleading pins.

## Verification

- Adapt old anchor tests.
- Adapt old overlay regression tests.
- Manual extension smoke test.
