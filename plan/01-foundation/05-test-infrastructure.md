# Test Infrastructure

## Status

Completed

## Goal

Set up shared test tooling so every package can add focused tests as implementation proceeds.

## Dependencies

- Repo workspace

## Scope

- Add Vitest config patterns for packages and apps.
- Add TypeScript test setup where needed.
- Add root `pnpm test` script.
- Add package-level test scripts.
- Decide whether old Playwright extension config is copied now or deferred.

## Out Of Scope

- Writing all feature tests.
- Full extension E2E coverage.

## Acceptance Criteria

- `pnpm test` runs all available unit tests.
- Individual package test scripts work.
- Empty/no-test package behavior is not disruptive.

## Verification

- `pnpm test` passed after `@agent-qa/core` tests were added.
- Workspace Vitest config excludes `dist` so compiled tests are not run twice after builds.
