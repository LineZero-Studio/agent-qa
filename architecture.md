# Agent QA Architecture Spec

## Status

This spec is based on the approved product baseline in `project.md` and the architecture decisions made collaboratively after product approval.

## System Overview

Agent QA is a Chrome-based human QA capture system backed by hosted secret-link storage and constrained local agent tooling.

The system has three primary runtime surfaces:

- Chrome extension: human capture UX for pinned and unattached page notes.
- Hosted API/storage: shared source of truth for live mutable note collections.
- Local agent tooling: MCP tools and a thin CLI that let agents read notes and append constrained implementation updates.

The MVP uses a single unguessable collection token/link with full collection access. Even with that token model, the API should expose separate human/full-edit routes and constrained agent mutation routes so agent clients do not need broad write surfaces.

## Repository Architecture

Build in the new `agent-qa` repository and copy/adapt reusable modules from `legacy-qa-extension`.

Use a `pnpm` monorepo.

Proposed top-level structure:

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

Responsibilities:

- `apps/extension`: WXT React TypeScript Chrome extension for human capture.
- `apps/api`: Hono API deployed on Vercel.
- `packages/core`: shared schemas, DTOs, validation constants, status rules, and note/collection types.
- `packages/agent-client`: constrained client used by MCP and CLI.
- `packages/mcp`: local MCP server/tools for agent access.
- `packages/cli`: thin manual/debug CLI over the same agent client.

`packages/core` must not contain extension runtime state, API database models, MCP transport details, or UI component types.

## Reuse From `legacy-qa-extension`

Reuse or adapt:

- WXT extension shell.
- React side panel structure.
- Content script setup.
- Shadow DOM overlay root.
- Element highlight and pin overlay logic.
- Anchor extraction and matching helpers.
- Local draft recovery patterns.
- Hono API structure.
- Zod validation pattern.
- Drizzle setup pattern.

Remove or replace:

- Immutable publish/fork/canonical version model.
- Public-slug revision graph semantics.
- Team handoff assumptions.
- API routes built around frozen session snapshots.
- Agent-visible behavior in the human UI.

## Core Domain Model

The core model is a live mutable note collection.

Collection fields should include:

- Collection ID.
- Secret token or public secret identifier.
- Human label.
- Created timestamp.
- Updated timestamp.

Note fields should include:

- Stable note ID.
- Collection ID.
- Note type: pinned element or unattached page note.
- Human-authored body.
- Status.
- Captured exact URL.
- Page title when available.
- Optional anchor data for pinned notes.
- Optional anchor snapshot for stale/unmatched context.
- Optional `context` JSON placeholder.
- Created timestamp.
- Updated timestamp.

Agent update fields should include:

- Stable update ID.
- Note ID.
- Status change when applicable.
- Implementation note body when applicable.
- Created timestamp.

Changed-file link fields should include:

- Stable link ID.
- Agent update ID or note ID.
- File path.
- Optional line reference or summary.
- Created timestamp.

## Status Rules

Supported statuses:

- `open`
- `attempted`
- `needs_review`
- `verified`
- `wont_fix`
- `stale`

Default status is `open`.

Human-only statuses:

- `verified`
- `wont_fix`

Agent-allowed statuses:

- `attempted`
- `needs_review`
- `stale` when produced by supported tooling or mismatch detection.

Agents must use constrained agent endpoints/client methods for status updates and implementation notes.

## Hosted API Architecture

Use Hono on Vercel with Neon/Postgres and Drizzle.

The API owns:

- Collection creation.
- Collection loading by secret token/link.
- Human note creation/edit/delete/re-anchor operations.
- Hosted autosave after first share.
- Agent-readable note queries.
- Constrained agent append/status operations.
- Validation with shared schemas from `packages/core`.

The API should be route-versioned, for example under `/v1`.

The API should use one MVP secret token model:

- A valid collection token grants full collection access.
- No accounts, user roles, or permissions exist in MVP.
- Agent clients still call constrained endpoints by design.

## API Route Shape

Exact routes can be finalized in implementation, but the architecture should support:

Human/full-edit routes:

```txt
POST   /v1/collections
GET    /v1/collections/:token
PATCH  /v1/collections/:token
POST   /v1/collections/:token/notes
PATCH  /v1/collections/:token/notes/:noteId
DELETE /v1/collections/:token/notes/:noteId
```

Agent constrained routes:

```txt
GET  /v1/agent/collections/:token/notes
GET  /v1/agent/collections/:token/notes/:noteId
GET  /v1/agent/collections/:token/notes/by-url
POST /v1/agent/collections/:token/notes/:noteId/status
POST /v1/agent/collections/:token/notes/:noteId/implementation-notes
POST /v1/agent/collections/:token/notes/:noteId/changed-files
```

The agent endpoints should not support creating notes, editing human-authored note text, deleting notes, or setting human-only statuses.

## Hosted Storage Architecture

Use hybrid relational storage:

- Relational rows for collections.
- Relational rows for notes.
- Relational rows for agent updates.
- Relational rows for changed-file links.
- JSON fields for browser anchor data and optional context data.

Minimum tables:

```txt
collections
notes
agent_updates
changed_files
```

Recommended note columns:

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

This design avoids whole-collection overwrite problems while keeping anchor/context data flexible.

## Chrome Extension Architecture

Use WXT with React and TypeScript.

The extension owns human capture UX:

- New/load collection UI.
- Collection label entry.
- Local draft recovery before first share.
- Share/load secret link/token flow.
- Hosted autosave after first share.
- Side panel note list.
- Pinned note creation.
- Unattached page note creation.
- Human note edit/delete.
- Re-anchor flow.
- Status display and human-only status actions when included in UI.

### Side Panel

The side panel is the primary human UI.

It owns:

- Collection UI state.
- Active tab connection state.
- Note list state.
- Share/load flow.
- Local draft restore prompts.
- Unattached page note creation.
- Hosted save/autosave status.

Unattached page notes should appear above pinned/page-positioned notes in the sidebar.

### Content Script

The content script owns page-specific behavior:

- Element measurement.
- Element selection.
- Anchor extraction.
- Anchor matching.
- Page overlays.
- Highlight rendering.
- Pin placement.
- Re-anchor picking.

### Shadow DOM Overlay

Injected UI should live inside a Shadow DOM overlay root to isolate extension UI from page CSS.

The overlay should contain:

- Highlight layer.
- Pin layer.
- Optional comment editor/popover layer if retained from the old UX.

High-frequency hover highlights and pin positioning may use imperative DOM updates for performance.

### Background Service Worker

The service worker should not own primary collection state.

It may broker:

- Content script injection/setup.
- Active tab lookup.
- Pending load state.
- Extension URL handling.

### Local Draft Recovery

Use `chrome.storage.local` for:

- Draft collection state before first share.
- Pending collection load state.
- Extension settings such as modifier key.

After first share, hosted storage is the source of truth and extension edits should autosave to the hosted API.

## Anchor Architecture

Reuse the layered robust anchor strategy from the old extension.

Pinned notes should store:

- Generated selector.
- DOM path or structural path.
- Tag name.
- Stable attributes when available.
- Text or accessible-label snapshot when useful.
- Original anchor snapshot.

Matching should:

1. Try generated selector and validate candidate confidence.
2. Try DOM/structural path and validate confidence.
3. Search by stable attributes and bounded text snapshot.
4. Mark the note unmatched/stale if confidence is insufficient.

Unmatched notes remain readable and visible. They should not disappear or render a misleading pin.

## URL Matching Architecture

Each note stores the exact captured URL.

Lookups use:

1. Exact URL match first.
2. Same path/query fallback inside the same collection when exact matches are absent or explicitly requested.

Fallback behavior exists to support local/deployed parity without configuration.

Fallback matches should be clearly identified as fallback matches in agent responses and UI where relevant.

## Agent Access Architecture

Agents do not write directly to hosted storage.

Agents use local tooling:

- MCP server/tools for normal agent use.
- Thin CLI over the same client for debugging/manual use.
- Shared constrained client in `packages/agent-client`.

Tooling reads configuration from:

1. Repo-local `.agent-qa/config.json`.
2. Environment variable overrides.

Environment variables should be able to override API URL and collection token.

Repo-local config should be gitignored by default if it contains secrets.

Expected MCP/tool operations:

- `get_notes_for_url`
- `list_open_notes`
- `get_note`
- `mark_attempted`
- `mark_needs_review`
- `append_implementation_note`
- `link_changed_files`

The agent client must not expose human note creation, human text editing, note deletion, or human-only status updates.

## Optional Context Capture Architecture

V1 includes an optional `context` JSON placeholder on notes.

Do not add screenshot/blob storage in the MVP architecture.

Potential future context data:

- Screenshot references.
- DOM/text snapshot.
- Element bounds.
- Viewport metadata.
- Console error summaries.
- Network failure summaries.

If implemented later, context capture should be controlled by a reviewer toggle.

## Security Model

MVP security is secret-link based.

- Collection tokens should be high entropy and URL-safe.
- Anyone with the token can access the collection.
- No account, team, role, or permission system exists in MVP.
- API should validate all input.
- API should use reasonable rate limiting for MVP protection.

This is intentionally not a full multi-user permission model.

## Concurrency Model

Collections are live mutable after sharing.

The API should update notes individually rather than overwriting whole collections.

MVP can use last-write-wins for note edits unless implementation discovery identifies an easy lightweight revision check.

Agent updates should append records instead of replacing human note data.

## Deployment Architecture

Hosted components:

- API deployed to Vercel.
- Neon/Postgres database.

Local components:

- Chrome extension installed locally during development.
- MCP server/CLI run locally inside or near the target repo.

The exact packaging and install workflow is deferred to `implementation.md`.

## Architecture Risks

- Secret-link write access is simple but weak if a token leaks.
- Live mutable collection editing needs basic conflict behavior.
- Same path/query fallback can produce false positives across environments.
- Reusing the old extension may require careful removal of fork/version assumptions.
- Hidden agent implementation notes may reduce human visibility until a later UI surfaces them.
- Future screenshot/blob context capture will require additional storage and privacy decisions.

## Deferred Decisions

- Exact package names.
- Exact API request/response schemas.
- Exact Drizzle table definitions.
- Whether context capture is included in v1 implementation or only schema-ready.
- Exact CLI command names.
- Exact MCP transport/startup workflow.
- Extension deployment/distribution process.
