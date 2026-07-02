# Agent QA

Agent QA is an early-stage browser QA capture and agent handoff system.

The goal is to let a human reviewer leave page-aware QA notes through a Chrome capture UX, then let a coding agent retrieve those notes through constrained local tools and append implementation status without editing the original human feedback.

## Status

MVP implementation is in progress. The core/API/extension/agent-tooling vertical slice is implemented locally. Specs remain in:

- `project.md`
- `architecture.md`
- `implementation.md`
- `plan/`

## Development

Copy the example environment file and fill in local values:

```sh
cp .env.example .env.local
```

Install dependencies:

```sh
pnpm install
```

Common commands:

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm dev:api
pnpm dev:extension
```

For the local developer-to-Codex workflow, see `docs/local-codex-quickstart.md`.

Run the API locally:

```sh
pnpm db:migrate
pnpm dev:api
```

Build the Chrome extension and load it unpacked from `apps/extension/.output/chrome-mv3`:

```sh
pnpm --filter @agent-qa/extension build
```

Initialize agent tooling for a shared collection:

```sh
pnpm --filter @agent-qa/cli agent-qa init --collection aq_xxx --api-url http://localhost:8787
```

Useful agent commands:

```sh
pnpm --filter @agent-qa/cli agent-qa list
pnpm --filter @agent-qa/cli agent-qa for-url "https://example.com/page"
pnpm --filter @agent-qa/cli agent-qa attempted note_id --body "Implemented."
```

## Docs

- `docs/smoke-test.md`
- `docs/local-codex-quickstart.md`
- `docs/manual-qa-checklist.md`
- `docs/deployment.md`
- `docs/code-reuse-inventory.md`

## Security

The MVP uses secret collection tokens. Local agent config should live under `.agent-qa/`, which is ignored by Git. Until accounts and permissions exist, anyone with a collection token can access that collection.

See `SECURITY.md` before running a public deployment.

## License

MIT
