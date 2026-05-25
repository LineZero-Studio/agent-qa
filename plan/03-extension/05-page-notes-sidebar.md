# Page Notes And Sidebar

## Status

Completed

## Goal

Add unattached page notes and sidebar ordering behavior.

## Dependencies

- Extension model migration
- Human API client or local draft flow

## Scope

- Add UI action to create an unattached page note.
- Add edit/delete for page notes.
- Display page notes above pinned notes.
- Preserve status display.
- Ensure page notes do not require anchor matching.

## Out Of Scope

- Pinned note overlay behavior.
- Agent implementation notes in human UI.

## Acceptance Criteria

- Reviewer can create, edit, and delete unattached page notes.
- Page notes appear in sidebar above pinned notes.
- Page notes save locally before share and hosted after share.

## Verification

- Add component/state tests if practical.
- Manual extension check.
