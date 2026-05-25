# Agent QA Implementation Spec

## Status

This spec implements the approved product and architecture baselines from `project.md` and `architecture.md`.

## Implementation Summary

Build a `pnpm` monorepo named around the `@agent-qa/*` package namespace.

Initial implementation should be contract-first, then proceed through thin end-to-end vertical slices before deepening the extension capture UX.

The MVP should reuse code from `legacy-qa-extension` where practical, especially the WXT extension capture workflow, anchor helpers, overlay behavior, Hono API patterns, Drizzle setup, and Vitest tests.

## Repository Setup

Create these root files:

```txt
package.json
pnpm-workspace.yaml
tsconfig.base.json
.gitignore
README.md
```

Workspace layout:

```txt
apps/
  extension/
  api/
packages/
  core/
  agent-client/
  mcp/
  cli/
```

Recommended root scripts:

```txt
pnpm build
pnpm typecheck
pnpm test
pnpm dev:api
pnpm dev:extension
pnpm db:generate
pnpm db:migrate
```

Package names:

```txt
@agent-qa/core
@agent-qa/agent-client
@agent-qa/mcp
@agent-qa/cli
@agent-qa/api
@agent-qa/extension
```

## Build Order

Implement in this order:

1. Repository and workspace foundation.
2. `packages/core` schemas, DTOs, validation constants, and status rules.
3. `apps/api` hosted collection/note persistence with basic create/load/update routes.
4. Thin extension vertical: create/load/share a collection and save simple notes.
5. `packages/agent-client` read and constrained append/status operations.
6. `packages/cli` init/read/append/debug commands.
7. `packages/mcp` tool handlers over the agent client.
8. Full extension capture reuse: pinned notes, overlay pins, re-anchor, draft recovery.
9. Minimal v1 context capture for element/page metadata.

The first complete vertical slice should prove that:

- A collection can be created.
- A note can be added by the extension or a temporary test client.
- An agent client can list/read notes.
- The agent client can mark a note attempted and append an implementation note.

## Core Package

`packages/core` owns shared contracts only.

It should export:

- Constants for note text length, collection label length, note count limits, and token validation.
- Status schema and status rule helpers.
- Collection schemas.
- Note schemas.
- Anchor schemas adapted from `legacy-qa-extension`.
- Context schemas for minimal v1 context capture.
- Human request DTO schemas.
- Agent request DTO schemas.
- API response DTO schemas.
- Inferred TypeScript types.

It should not export:

- Drizzle table types.
- Extension runtime state.
- React component types.
- MCP transport details.
- CLI command parsing details.

### Core Status Rules

Core should expose helpers such as:

```ts
isHumanOnlyStatus(status)
isAgentAllowedStatus(status)
assertAgentCanSetStatus(status)
```

MVP statuses:

```txt
open
attempted
needs_review
verified
wont_fix
stale
```

Default note status is `open`.

## Core Data Shapes

Recommended public DTO shape:

```ts
type Collection = {
  id: string;
  token: string;
  label: string;
  createdAt: string;
  updatedAt: string;
};

type Note = {
  id: string;
  collectionId: string;
  kind: 'pinned' | 'page';
  status: NoteStatus;
  body: string;
  pageUrl: string;
  pageTitle?: string;
  anchor?: AnchorData;
  context?: NoteContext;
  createdAt: string;
  updatedAt: string;
};

type AgentUpdate = {
  id: string;
  noteId: string;
  status?: AgentAllowedStatus;
  body?: string;
  changedFiles?: ChangedFileLink[];
  createdAt: string;
};
```

Exact names may change during implementation, but human note text and agent implementation updates must remain separate.

## Minimal V1 Context Capture

V1 should store cheap structured context when available:

- Element text snapshot.
- Element bounding box.
- Viewport size.
- Device pixel ratio.
- Captured timestamp.

Screenshots, console logs, network failures, and binary/blob storage are deferred.

The `context` field should remain optional.

## API App

`apps/api` should use:

- Hono.
- Vercel deployment target.
- Neon/Postgres.
- Drizzle.
- Zod validation through `@agent-qa/core`.
- Vitest for route/service tests.

Environment variables:

```txt
DATABASE_URL
AGENT_QA_ALLOWED_ORIGINS
```

Use route versioning under `/v1`.

### API Routes

Initial routes should include:

```txt
GET    /v1/health
POST   /v1/collections
GET    /v1/collections/:token
PATCH  /v1/collections/:token
POST   /v1/collections/:token/notes
PATCH  /v1/collections/:token/notes/:noteId
DELETE /v1/collections/:token/notes/:noteId
GET    /v1/agent/collections/:token/notes
GET    /v1/agent/collections/:token/notes/:noteId
GET    /v1/agent/collections/:token/notes/by-url
POST   /v1/agent/collections/:token/notes/:noteId/status
POST   /v1/agent/collections/:token/notes/:noteId/implementation-notes
POST   /v1/agent/collections/:token/notes/:noteId/changed-files
```

The agent routes must reject:

- Note creation.
- Human body edits.
- Note deletion.
- `verified` status.
- `wont_fix` status.

### API Services

Organize service logic around:

- collections
- notes
- agent updates
- URL lookup
- token generation

Token generation should use high-entropy URL-safe values.

## Database Implementation

Minimum Drizzle tables:

```txt
collections
notes
agent_updates
changed_files
```

Recommended columns:

`collections`

- `id`
- `token`
- `label`
- `created_at`
- `updated_at`

`notes`

- `id`
- `collection_id`
- `kind`
- `status`
- `body`
- `page_url`
- `page_title`
- `anchor_json`
- `context_json`
- `created_at`
- `updated_at`

`agent_updates`

- `id`
- `note_id`
- `status`
- `body`
- `created_at`

`changed_files`

- `id`
- `agent_update_id`
- `note_id`
- `path`
- `line`
- `summary`
- `created_at`

Indexes should include:

- collection token lookup.
- notes by collection.
- notes by collection + exact URL.
- notes by collection + status.

## Extension App

`apps/extension` should use:

- WXT.
- React.
- TypeScript.
- Side panel entry.
- Content script entry.
- Background service worker entry.
- Shadow DOM overlay.
- `chrome.storage.local` for local draft and settings.

Copy/adapt from `legacy-qa-extension/apps/extension`:

- WXT config.
- entrypoint structure.
- side panel scaffold.
- content script setup.
- overlay/highlight/pin implementation.
- anchor helpers/tests.
- modifier-key helpers.
- draft storage patterns.

Immediately remove or reshape:

- fork confirmation.
- canonical/newer-version indicator.
- immutable share assumptions.
- old `@qa-notes/*` package imports.
- backend API calls tied to frozen sessions.

### Extension MVP Features

The extension should support:

- Create local draft collection with label.
- Add pinned note by modifier-clicking an element.
- Add unattached page note from side panel.
- View notes in sidebar.
- Show unattached notes above pinned notes.
- Edit human note text.
- Delete human notes.
- Re-anchor pinned notes.
- Share collection to hosted API.
- Load collection by secret token/link.
- Autosave edits to hosted API after first share.
- Restore local draft before first share.
- Render pins for matched pinned notes.
- Keep unmatched notes visible.

### Extension API Client

The extension can have its own human/full-edit API client because it needs human note creation/edit/delete operations.

Do not use the agent client for human extension mutations.

## Agent Client Package

`packages/agent-client` owns constrained agent operations.

It should expose functions such as:

```ts
getNotesForUrl(input)
listOpenNotes(input)
getNote(input)
markAttempted(input)
markNeedsReview(input)
appendImplementationNote(input)
linkChangedFiles(input)
```

It should read config from resolved inputs, not directly from process state.

It must not expose:

- Create note.
- Edit human note body.
- Delete note.
- Set `verified`.
- Set `wont_fix`.

## CLI Package

`packages/cli` should provide a thin manual/debug interface over `@agent-qa/agent-client`.

Initial commands:

```txt
agent-qa init --collection <token> --api-url <url>
agent-qa notes list
agent-qa notes for-url <url>
agent-qa notes get <note-id>
agent-qa notes attempted <note-id> --message <text>
agent-qa notes needs-review <note-id> --message <text>
agent-qa notes link-file <note-id> <path>
```

`agent-qa init` should write `.agent-qa/config.json`.

The config file should be gitignored if it contains a secret collection token.

Environment variable overrides:

```txt
AGENT_QA_API_URL
AGENT_QA_COLLECTION_TOKEN
```

## MCP Package

`packages/mcp` should expose agent tools over the same `@agent-qa/agent-client` functions.

Initial tools:

- `get_notes_for_url`
- `list_open_notes`
- `get_note`
- `mark_attempted`
- `mark_needs_review`
- `append_implementation_note`
- `link_changed_files`

Tool handlers should enforce the same constraints as the agent client.

MCP tests can call tool handlers directly without requiring a full agent runtime.

## URL Matching Implementation

`getNotesForUrl` should:

1. Query exact URL matches first.
2. If exact matches exist, return them as exact matches.
3. If no exact matches exist, query same path/query within the same collection.
4. Return fallback matches with metadata indicating fallback behavior.

The API and client should preserve whether a note was returned by exact match or fallback match.

## Testing Strategy

Use Vitest for:

- `packages/core` schemas and status rules.
- `apps/api` route/service tests where practical.
- `packages/agent-client` allowed/disallowed mutations.
- `packages/mcp` tool handler smoke tests.

Adapt old extension tests for:

- Anchor creation and matching.
- Overlay regression checks.
- Modifier helper behavior.
- Extension state helpers where practical.

Full extension E2E with Playwright can be scaffolded from the old repo but is deferred until the MVP is stable.

## Documentation

Root `README.md` should explain:

- What Agent QA is.
- How to install dependencies.
- How to run API locally.
- How to run/build extension locally.
- How to initialize agent config.
- How to run tests.

Add development notes for:

- Copying/adapting from `legacy-qa-extension`.
- Required environment variables.
- Secret-token limitations.
- Agent mutation boundaries.

## Implementation Risks

- Extension reuse may require broader refactors than expected because old state flows assume immutable shared sessions.
- Hosted autosave needs clear failure UI so reviewers know whether notes were persisted.
- One full-access token means the API cannot truly distinguish human and agent callers in MVP.
- Same path/query fallback must be marked clearly to avoid agents acting on the wrong environment.
- MCP packaging may need environment-specific setup details after the first working implementation.

## Deferred From Implementation

- Accounts.
- Permissions.
- Separate read/write/agent tokens.
- Immutable versioning/forks.
- Screenshot/blob storage.
- Console/network capture.
- Human-facing display of agent implementation notes.
- Full browser extension E2E coverage before the MVP vertical is stable.
