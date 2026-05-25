# Agent Client Operations

## Status

Completed

## Goal

Implement `@agent-qa/agent-client` constrained operations over hosted agent endpoints.

## Dependencies

- Agent note routes
- Agent config resolution

## Scope

- Implement note list/read operations.
- Implement notes-for-URL operation with exact/fallback metadata.
- Implement `markAttempted`.
- Implement `markNeedsReview`.
- Implement `appendImplementationNote`.
- Implement `linkChangedFiles`.
- Validate responses with core schemas.

## Out Of Scope

- CLI command parsing.
- MCP transport.
- Human note mutation operations.

## Acceptance Criteria

- Client exposes only constrained agent operations.
- Client does not expose create/edit/delete human note operations.
- Client rejects disallowed status updates before or after API response as appropriate.

## Verification

- Add tests with mocked fetch for allowed and disallowed operations.
