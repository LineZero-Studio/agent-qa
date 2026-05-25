# Agent Config Resolution

## Status

Completed

## Goal

Implement shared local config resolution for agent tooling.

## Dependencies

- Core contract package

## Scope

- Define `.agent-qa/config.json` shape.
- Resolve API URL and collection token from repo-local config.
- Support environment variable overrides.
- Validate config and return clear errors.

## Out Of Scope

- CLI init command.
- MCP server startup.

## Acceptance Criteria

- Config can be read from `.agent-qa/config.json`.
- `AGENT_QA_API_URL` and `AGENT_QA_COLLECTION_TOKEN` override file values.
- Missing config produces actionable error text.

## Verification

- Add unit tests for config resolution.
