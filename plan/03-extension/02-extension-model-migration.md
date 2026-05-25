# Extension Model Migration

## Status

Completed

## Goal

Migrate extension state from old session snapshots to live mutable Agent QA collections and notes.

## Dependencies

- Copy extension shell
- Core contract package

## Scope

- Replace old session types with collection/note types.
- Remove fork/canonical/newer-version state.
- Add note kind handling for pinned vs page notes.
- Add status display state.
- Preserve human note edit/delete behavior.

## Out Of Scope

- Hosted autosave.
- Re-anchor implementation.
- Agent implementation-note UI.

## Acceptance Criteria

- Side panel state represents a collection and notes.
- Note body remains human-authored text.
- Extension no longer references old immutable/fork state.

## Verification

- Add or adapt unit tests for state helpers.
- Run extension typecheck.
