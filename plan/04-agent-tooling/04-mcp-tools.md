# MCP Tools

## Status

Completed

## Goal

Expose constrained Agent QA operations as MCP tools for coding agents.

## Dependencies

- Agent client operations
- Agent config resolution

## Scope

- Add MCP package.
- Implement tools:
  - `get_notes_for_url`
  - `list_open_notes`
  - `get_note`
  - `mark_attempted`
  - `mark_needs_review`
  - `append_implementation_note`
  - `link_changed_files`
- Use shared config resolution.
- Return exact/fallback URL match metadata.

## Out Of Scope

- Human note mutation tools.
- Agent note creation.
- Full plugin packaging.

## Acceptance Criteria

- MCP handlers call the same agent client as CLI.
- Tool schemas reject missing required fields.
- No tool allows editing human note body, deleting notes, or setting human-only statuses.

## Verification

- Add smoke tests that call tool handlers directly.
