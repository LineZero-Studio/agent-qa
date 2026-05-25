# Repo Workspace

## Status

Completed

## Goal

Create the `pnpm` monorepo foundation for Agent QA.

## Dependencies

- Approved `project.md`
- Approved `architecture.md`
- Approved `implementation.md`

## Scope

- Create root workspace files.
- Add `apps/` and `packages/` workspace structure.
- Add root package scripts for build, typecheck, test, API dev, extension dev, and DB commands.
- Add base TypeScript config.
- Add root README placeholder.
- Add `.gitignore`, including `.agent-qa/` local secret config.

## Out Of Scope

- Implementing package logic.
- Copying old extension source.
- Adding database schema.

## Acceptance Criteria

- `pnpm-workspace.yaml` includes `apps/*` and `packages/*`.
- Root `package.json` has workspace scripts.
- Empty package/app directories can be added without changing workspace config.
- `.agent-qa/` is ignored by default.

## Verification

- `pnpm install` passed.
- `pnpm typecheck` passed.
- `pnpm test` passed with no test files yet.
- `pnpm build` passed.
