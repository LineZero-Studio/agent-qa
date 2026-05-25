# Human Note Routes

## Status

Completed

## Goal

Implement human/full-edit note routes used by the extension.

## Dependencies

- Collection routes
- Database schema
- Core contract package

## Scope

- Add `POST /v1/collections/:token/notes`.
- Add `PATCH /v1/collections/:token/notes/:noteId`.
- Add `DELETE /v1/collections/:token/notes/:noteId`.
- Support pinned and unattached page notes.
- Support human body edits.
- Support re-anchor updates through anchor replacement.
- Support human status updates, including `verified` and `wont_fix`.

## Out Of Scope

- Agent constrained routes.
- Extension UI.

## Acceptance Criteria

- Notes can be created, edited, deleted, and loaded through collection load.
- Pinned notes validate anchor data.
- Page notes do not require anchor data.
- Human note body remains the source human text and is not mixed with agent update text.
- Pin placement persists through `pin_placement_json`.

## Verification

- Route tests added for create, edit body, delete, and invalid create body.
- `pnpm --filter @agent-qa/api typecheck` passed.
- `pnpm --filter @agent-qa/api test` passed.
- `pnpm --filter @agent-qa/api db:generate` generated `0001_complex_katie_power.sql`.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
