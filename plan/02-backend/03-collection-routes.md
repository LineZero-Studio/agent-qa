# Collection Routes

## Status

Completed

## Goal

Implement hosted collection creation, loading, and label update routes.

## Dependencies

- API scaffold
- Database schema
- Core contract package

## Scope

- Implement high-entropy collection token generation.
- Add `POST /v1/collections`.
- Add `GET /v1/collections/:token`.
- Add `PATCH /v1/collections/:token`.
- Return collection metadata and notes where appropriate.

## Out Of Scope

- Note create/edit/delete routes.
- Agent routes.
- Extension integration.

## Acceptance Criteria

- Collection creation requires a valid label.
- Collection load by token returns collection data with notes.
- Invalid tokens return structured errors.
- Label update validates input and updates `updated_at`.

## Verification

- Route tests added for create, load, update, and invalid token using injectable services.
- Token tests added for validity and uniqueness.
- `pnpm --filter @agent-qa/api typecheck` passed.
- `pnpm --filter @agent-qa/api test` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
