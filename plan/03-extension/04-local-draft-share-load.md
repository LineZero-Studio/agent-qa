# Local Draft, Share, And Load

## Status

Completed

## Goal

Implement local draft behavior before first share and hosted collection load/share behavior.

## Dependencies

- Human API client
- Extension model migration

## Scope

- Store local draft collection in `chrome.storage.local`.
- Restore draft before first share.
- Share local draft by creating hosted collection and notes.
- Load hosted collection by token/link.
- Store pending load state when needed.
- Display token/link after share.

## Out Of Scope

- Hosted autosave after share.
- Agent config snippets.

## Acceptance Criteria

- Reviewer can create a draft with a label.
- Draft can be restored before sharing.
- Reviewer can share a draft to hosted storage.
- Reviewer can load a collection by token/link.

## Verification

- Add storage helper tests where practical.
- Manual smoke test in extension dev build.
