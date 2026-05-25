# Human API Client

## Status

Completed

## Goal

Implement the extension's human/full-edit API client for collection and note operations.

## Dependencies

- Extension model migration
- API collection routes
- Human note routes

## Scope

- Add extension API client functions for create/load/update collection.
- Add note create/edit/delete calls.
- Add token/link parsing helpers.
- Validate responses with `@agent-qa/core` schemas.

## Out Of Scope

- Agent client.
- MCP/CLI tooling.
- Autosave UI.

## Acceptance Criteria

- Extension can call hosted API for human collection/note operations.
- API errors are surfaced as useful messages.
- Client code does not expose agent-only concepts to human UI.

## Verification

- Add lightweight API client tests with mocked fetch if practical.
