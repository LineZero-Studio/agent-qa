# API Scaffold

## Status

Completed

## Goal

Create the hosted API app scaffold using Hono, Vercel conventions, TypeScript, and shared core schemas.

## Dependencies

- Repo workspace
- Core contract package
- Test infrastructure

## Scope

- Create `apps/api`.
- Add Hono app entry.
- Add Vercel API entry.
- Add local dev server entry.
- Add environment parsing for `DATABASE_URL` and allowed origins.
- Add `/v1/health`.
- Add basic error handling.

## Out Of Scope

- Database schema.
- Collection/note persistence.
- Agent routes.

## Acceptance Criteria

- API has a local dev entry.
- `/v1/health` returns a successful response.
- Not-found and error handling return structured JSON.

## Verification

- Vitest health/not-found smoke tests added.
- `pnpm --filter @agent-qa/api typecheck` passed.
- `pnpm --filter @agent-qa/api test` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
