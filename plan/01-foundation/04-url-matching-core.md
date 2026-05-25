# URL Matching Core

## Status

Completed

## Goal

Add shared URL matching helpers for exact URL and same path/query fallback behavior.

## Dependencies

- Core contract package

## Scope

- Implement URL normalization helpers in `@agent-qa/core`.
- Preserve exact URL matching as the primary path.
- Add same path/query comparison for fallback matching inside a collection.
- Define response metadata for `exact` vs `fallback` matches.

## Out Of Scope

- API query implementation.
- Extension UI for fallback messaging.

## Acceptance Criteria

- Exact URL matches are distinguishable from fallback matches.
- Hostname differences can be ignored only for fallback path/query comparison.
- Invalid URLs are handled predictably.

## Verification

- Vitest tests added for localhost/deployed equivalent paths, different paths, query strings, hash handling, and exact-vs-fallback precedence.
- `pnpm --filter @agent-qa/core test` passed.
