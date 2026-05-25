# Minimal Context Capture

## Status

Completed

## Goal

Capture cheap page and element context for notes in v1.

## Dependencies

- Pinned note capture
- Page notes and sidebar
- Core context schema

## Scope

- Store viewport size, device pixel ratio, and captured timestamp.
- For pinned notes, store element bounds and text snapshot when available.
- For page notes, store page-level viewport/captured timestamp.
- Persist context locally and hosted.

## Out Of Scope

- Screenshots.
- Console logs.
- Network failures.
- Blob storage.

## Acceptance Criteria

- New notes include context when available.
- Missing context does not block note creation.
- Agent note responses include context.

## Verification

- Add helper tests for context creation where practical.
- Manual note creation check.
