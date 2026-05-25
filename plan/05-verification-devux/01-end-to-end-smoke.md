# End-to-End Smoke

## Status

Completed

## Goal

Verify the first complete human-to-agent workflow across API, extension, CLI, and MCP/client layers.

## Dependencies

- Collection routes
- Human note routes
- Agent note routes
- Local draft/share/load
- Agent client operations
- CLI init and commands
- MCP tools

## Scope

- Run local API.
- Create or share a collection.
- Add a note.
- Configure local agent tooling.
- Retrieve note by URL.
- Mark attempted.
- Append implementation note.
- Link changed file.
- Reload collection and confirm human note remains unchanged.

## Out Of Scope

- Full browser extension E2E automation.
- Production deployment validation.

## Acceptance Criteria

- A real collection can move through the full workflow.
- Agent metadata is appended separately from human note text.
- Disallowed agent actions remain unavailable.

## Verification

- Document smoke-test steps in repo docs.
- Run smoke test manually before MVP milestone closure.
