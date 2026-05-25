# Re-anchor And Stale Notes

## Status

Completed

## Goal

Adapt re-anchor and unmatched/stale note behavior for Agent QA.

## Dependencies

- Pinned note capture
- Hosted autosave

## Scope

- Detect unmatched pinned notes during anchor matching.
- Keep unmatched notes visible in sidebar.
- Mark or display stale/unmatched state.
- Allow reviewer to start re-anchor flow.
- Replace anchor after selecting new element.
- Save re-anchor locally or hosted depending on collection state.

## Out Of Scope

- Agent-driven re-anchor.
- Automated visual diffing.

## Acceptance Criteria

- Unmatched notes do not render pins.
- Reviewer can re-anchor an unmatched note.
- Re-anchored note receives a new pin when matched.
- Re-anchor persists correctly.

## Verification

- Adapt old re-anchor/manual tests where practical.
- Manual stale-note workflow.
