# Copy Extension Shell

## Status

Completed

## Goal

Copy and adapt the old WXT extension shell into `apps/extension`.

## Dependencies

- Repo workspace
- Code reuse inventory

## Scope

- Copy WXT config, package config, TS config, entrypoint structure, CSS, and tests from `legacy-qa-extension/apps/extension`.
- Rename package to `@agent-qa/extension`.
- Replace old `@qa-notes/*` imports.
- Keep side panel, content script, background worker, and load entry scaffold.

## Out Of Scope

- Full state model migration.
- Hosted API integration.
- Agent tooling.

## Acceptance Criteria

- Extension app typechecks.
- Old `@qa-notes/api-contract` imports are removed from copied source.
- WXT dev/build scripts are present.
- A temporary `legacy-contract` shim keeps the copied session-era shell compiling until model migration removes old session/fork concepts.

## Verification

- `pnpm --filter @agent-qa/extension typecheck` passed.
- `pnpm --filter @agent-qa/extension test` passed.
- `pnpm --filter @agent-qa/extension build` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed.
- `pnpm build` passed.
