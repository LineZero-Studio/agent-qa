# Manual QA Checklist

## Setup

- API runs with `pnpm dev:api`.
- Neon-backed `DATABASE_URL` is configured and migrations have run.
- Playground runs with `pnpm dev:playground` at `http://localhost:5173`.
- Extension builds with `pnpm --filter @agent-qa/extension build`.
- Chrome loads `apps/extension/.output/chrome-mv3` as an unpacked extension.
- Agent config exists at `.agent-qa/config.json` or env vars are set.
- Local Codex MCP config points at `packages/mcp/dist/server.js`.

## Capture Flow

- Open `http://localhost:5173`.
- Create a new collection from the side panel.
- Save a local draft before sharing.
- Restore the draft after closing and reopening the side panel.
- Share the collection and copy the displayed token/link.
- Use a fresh shared token for each separate QA pass.
- Load the collection by token and by link.

## Page Notes

- Add an unattached page note.
- Edit the page note.
- Delete the page note.
- Confirm page notes appear above pinned notes.

## Pinned Notes

- Set a modifier key.
- Hold the modifier and click `#hero-title`.
- Save a pinned note.
- Confirm a numbered pin appears on the matched element.
- Edit and delete the note from both the pin editor and sidebar.
- Pin `#duplicate-target`, then try pinning `#duplicate-target` again and confirm the duplicate is rejected.
- Pin `#move-target`, then drag its pin and confirm the saved position persists after reload.

## Stale And Re-anchor

- Pin `#stale-target`.
- Click `Remove target` in the playground, then reload or reload the collection.
- Confirm no misleading pin renders.
- Confirm the unmatched note remains visible under the attention area.
- Re-anchor it to `#replacement-target`.
- Confirm the pin appears again and persists after reload.

## Hosted Autosave

- After sharing or loading, add/edit/delete a page note.
- Add/edit/delete a pinned note.
- Move a pin.
- Re-anchor a note.
- Reload the collection and confirm each change persisted.

## Agent Handoff

- Run `agent-qa list`.
- Run `agent-qa for-url <url>` and confirm exact/fallback match metadata.
- Run `agent-qa attempted <note-id>`.
- Run `agent-qa implementation-note <note-id> --body <text>`.
- Run `agent-qa changed-file <note-id> --path <path>`.
- Confirm the human note body is unchanged.

## Known MVP Limits

- The secret collection token grants full collection access in the hosted API.
- There is no account or permission model yet.
- Screenshots, console logs, and network capture are deferred.
- Full browser E2E automation is deferred.
