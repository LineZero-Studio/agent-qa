# Database Schema

## Status

Completed

## Goal

Implement Drizzle schema and migrations for Agent QA hosted storage.

## Dependencies

- API scaffold
- Core contract package

## Scope

- Add Drizzle config.
- Add database client.
- Add tables:
  - `collections`
  - `notes`
  - `agent_updates`
  - `changed_files`
- Add indexes for collection token lookup, notes by collection, notes by collection URL, and notes by collection status.
- Add migration generation scripts.

## Out Of Scope

- API routes that use the tables.
- Production deployment setup.

## Acceptance Criteria

- Schema supports pinned notes and page notes.
- `notes` includes `anchor_json` and `context_json`.
- Agent updates append separately from human note body.
- Changed files can link to agent updates and notes.
- Indexes exist for notes by collection, collection URL, and collection status.

## Verification

- Initial migration generated at `apps/api/drizzle/0000_careful_swarm.sql`.
- `pnpm --filter @agent-qa/api typecheck` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
