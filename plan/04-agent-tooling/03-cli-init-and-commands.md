# CLI Init And Commands

## Status

Completed

## Goal

Implement a thin CLI for manual setup and debugging over the agent client.

## Dependencies

- Agent client operations
- Agent config resolution

## Scope

- Add CLI package and binary.
- Implement `agent-qa init --collection <token> --api-url <url>`.
- Implement list/read/for-url commands.
- Implement attempted/needs-review/implementation note commands.
- Implement changed-file link command.
- Write `.agent-qa/config.json`.

## Out Of Scope

- Interactive terminal UI.
- Human note creation/edit/delete.

## Acceptance Criteria

- CLI init creates valid local config.
- CLI note commands call agent client operations.
- CLI output is readable for humans and useful for debugging.

## Verification

- Add command tests where practical.
- Manual CLI smoke test against local API.
