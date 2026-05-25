# Core Contract Package

## Status

Completed

## Goal

Implement `@agent-qa/core` as the shared source of schemas, DTOs, validation constants, and status rules.

## Dependencies

- Repo workspace
- Code reuse inventory

## Scope

- Create `packages/core`.
- Add Zod schemas for collections, notes, anchors, context, agent updates, and changed files.
- Add validation constants.
- Add status enum and helpers.
- Adapt anchor schemas from the old `api-contract` package.
- Export inferred TypeScript types.

## Out Of Scope

- Database models.
- Extension runtime state.
- API service logic.
- MCP or CLI transport logic.

## Acceptance Criteria

- Human note text and agent implementation updates are separate types.
- Agent-allowed statuses reject `verified` and `wont_fix`.
- Pinned and page note schemas are represented.
- Optional context supports element bounds, viewport, device pixel ratio, text snapshot, and captured timestamp.

## Verification

- Vitest coverage added for valid/invalid collections, notes, statuses, and agent status rules.
- `pnpm --filter @agent-qa/core test` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
