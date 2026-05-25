# Hosted Autosave

## Status

Completed

## Goal

Autosave edits to hosted storage after a collection has been shared or loaded.

## Dependencies

- Local draft, share, and load
- Human API client
- Page notes and/or pinned note capture

## Scope

- Detect hosted vs local draft state.
- Save note create/edit/delete operations to hosted API after share.
- Show save status and error state.
- Avoid whole-collection overwrite.
- Keep local state consistent with successful hosted responses.

## Out Of Scope

- Advanced conflict resolution.
- Offline queueing beyond basic error handling.

## Acceptance Criteria

- After share, note edits persist to hosted storage.
- Failed saves are visible to the reviewer.
- Reloading the collection reflects saved changes.

## Verification

- Manual hosted API smoke test.
- Unit tests for autosave state helpers if practical.
