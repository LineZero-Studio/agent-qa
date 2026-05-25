# API Contract Tests

## Status

Completed

## Goal

Add contract-level tests that protect API response shapes consumed by the extension and agent tooling.

## Dependencies

- Collection routes
- Human note routes
- Agent note routes

## Scope

- Test API responses parse with `@agent-qa/core` schemas.
- Cover collection load with notes.
- Cover agent URL lookup response metadata.
- Cover agent update response shapes.

## Out Of Scope

- Browser extension integration tests.
- MCP runtime tests.

## Acceptance Criteria

- API route responses remain aligned with shared schemas.
- Breaking response changes fail tests.

## Verification

- Contract response tests added for collection, collection-with-notes, note, agent URL match, agent update, and changed-file responses.
- `pnpm --filter @agent-qa/api test` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
