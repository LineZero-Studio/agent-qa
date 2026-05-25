# Contributing

This project is early-stage. Keep changes small, tested, and aligned with the existing package boundaries.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

Use `.env.example` as the starting point for local environment values.

## Pull Requests

- Do not commit `.env*` files, `.agent-qa/`, build output, logs, or real collection tokens.
- Run the relevant package checks before opening a PR.
- Add focused tests for behavior changes.
- Document security-sensitive changes in `SECURITY.md` or `docs/deployment.md` when relevant.
