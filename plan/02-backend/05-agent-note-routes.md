# Agent Note Routes

## Status

Completed

## Goal

Implement constrained agent routes for reading notes and appending implementation metadata.

## Dependencies

- Human note routes
- URL matching core

## Scope

- Add `GET /v1/agent/collections/:token/notes`.
- Add `GET /v1/agent/collections/:token/notes/:noteId`.
- Add `GET /v1/agent/collections/:token/notes/by-url`.
- Add `POST /v1/agent/collections/:token/notes/:noteId/status`.
- Add `POST /v1/agent/collections/:token/notes/:noteId/implementation-notes`.
- Add `POST /v1/agent/collections/:token/notes/:noteId/changed-files`.
- Enforce agent mutation constraints server-side.

## Out Of Scope

- MCP/CLI clients.
- Human extension UI for agent updates.

## Acceptance Criteria

- Agent can read notes.
- Agent can query by exact URL and fallback path/query.
- Agent can append implementation notes without editing human text.
- Agent can link changed files.
- Agent cannot create notes, delete notes, edit human body, or set `verified`/`wont_fix`.

## Verification

- Tests added for list, get, by-url, status updates, rejected human-only status, implementation notes, and changed-file links.
- `pnpm --filter @agent-qa/api typecheck` passed.
- `pnpm --filter @agent-qa/api test` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
