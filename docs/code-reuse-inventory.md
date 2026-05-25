# Code Reuse Inventory

## Purpose

This inventory maps reusable code from a legacy QA extension codebase into the new Agent QA architecture.

The new repo should copy/adapt code deliberately instead of importing old product assumptions such as immutable shared sessions, forks, canonical versions, or `@qa-notes/*` package names.

## Copy And Adapt

### Extension Shell

Source:

- `legacy-qa-extension/apps/extension/package.json`
- `legacy-qa-extension/apps/extension/wxt.config.ts`
- `legacy-qa-extension/apps/extension/tsconfig.json`
- `legacy-qa-extension/apps/extension/vitest.config.ts`
- `legacy-qa-extension/apps/extension/playwright.config.ts`
- `legacy-qa-extension/apps/extension/src/vite-env.d.ts`

Target:

- `apps/extension`

Adaptations:

- Rename package to `@agent-qa/extension`.
- Replace `@qa-notes/api-contract` imports with `@agent-qa/core`.
- Keep WXT, React, TypeScript, Vitest, and Playwright setup.
- Keep Playwright scaffold, but full extension E2E remains deferred.

### Extension Content Script And Overlay

Source:

- `legacy-qa-extension/apps/extension/src/entrypoints/content.content/index.ts`
- `legacy-qa-extension/apps/extension/src/entrypoints/content.content/overlay.ts`
- `legacy-qa-extension/apps/extension/src/entrypoints/content.content/overlay.css`
- `legacy-qa-extension/apps/extension/src/entrypoints/content.content/navigation-warning.ts`
- `legacy-qa-extension/apps/extension/src/entrypoints/content.content/*.test.ts`

Target:

- `apps/extension/src/entrypoints/content.content`

Adaptations:

- Keep modifier-click capture, highlight, pins, and re-anchor mechanics.
- Adapt note creation from old `QaComment` to Agent QA pinned notes.
- Add support for page notes in side panel only, not the overlay.
- Remove fork/version messaging.
- Preserve unmatched-note behavior without rendering misleading pins.

### Extension Side Panel

Source:

- `legacy-qa-extension/apps/extension/src/entrypoints/sidepanel/SidePanelApp.tsx`
- `legacy-qa-extension/apps/extension/src/entrypoints/sidepanel/main.tsx`
- `legacy-qa-extension/apps/extension/src/entrypoints/sidepanel/styles.css`
- `legacy-qa-extension/apps/extension/src/entrypoints/sidepanel/*.test.ts`

Target:

- `apps/extension/src/entrypoints/sidepanel`

Adaptations:

- Replace old session state with live mutable collection state.
- Add unattached page note creation.
- Display page notes above pinned notes.
- Remove canonical/newer-version indicator.
- Remove fork confirmation.
- Keep local draft restore before first share.
- Add hosted autosave status after first share.
- Do not surface agent implementation notes in MVP.

### Extension Helpers

Source:

- `legacy-qa-extension/apps/extension/src/lib/anchors.ts`
- `legacy-qa-extension/apps/extension/src/lib/anchors.test.ts`
- `legacy-qa-extension/apps/extension/src/lib/modifier.ts`
- `legacy-qa-extension/apps/extension/src/lib/modifier.test.ts`
- `legacy-qa-extension/apps/extension/src/lib/messages.ts`
- `legacy-qa-extension/apps/extension/src/lib/storage.ts`
- `legacy-qa-extension/apps/extension/src/lib/session-state.ts`
- `legacy-qa-extension/apps/extension/src/lib/status-copy.test.ts`

Target:

- `apps/extension/src/lib`
- selected schema pieces in `packages/core`

Adaptations:

- Move or mirror anchor types in `@agent-qa/core`.
- Keep anchor generation and confidence-based matching behavior.
- Keep modifier-key helpers.
- Replace session-state helpers with collection/note helpers.
- Replace storage keys with `agentQa:*` names.
- Replace old message types with collection/note message types.

### Extension Load Entry

Source:

- `legacy-qa-extension/apps/extension/src/entrypoints/load-session/index.html`
- `legacy-qa-extension/apps/extension/src/entrypoints/load-session/main.ts`

Target:

- `apps/extension/src/entrypoints/load-collection`

Adaptations:

- Rename session terminology to collection terminology.
- Load by collection token/link.
- Seed pending collection load state.

## Reference And Adapt

### API Runtime

Source:

- `legacy-qa-extension/apps/api/src/app.ts`
- `legacy-qa-extension/apps/api/src/dev.ts`
- `legacy-qa-extension/apps/api/src/env.ts`
- `legacy-qa-extension/apps/api/src/http/errors.ts`
- `legacy-qa-extension/apps/api/src/http/rate-limit.ts`
- `legacy-qa-extension/apps/api/api/[[...route]].ts`
- `legacy-qa-extension/apps/api/vercel.json`
- `legacy-qa-extension/apps/api/vitest.config.ts`

Target:

- `apps/api`

Adaptations:

- Keep Hono app structure.
- Keep local dev server pattern.
- Keep Vercel entry pattern.
- Keep structured error handling.
- Keep rate-limit pattern if still appropriate.
- Replace session routes with collection, human note, and agent note routes.

### Database Setup

Source:

- `legacy-qa-extension/apps/api/drizzle.config.ts`
- `legacy-qa-extension/apps/api/src/db/client.ts`
- `legacy-qa-extension/apps/api/src/db/schema.ts`

Target:

- `apps/api`

Adaptations:

- Keep Neon/Postgres and Drizzle setup.
- Replace `revision_roots` and `session_versions` with:
  - `collections`
  - `notes`
  - `agent_updates`
  - `changed_files`

### Token Generation

Source:

- `legacy-qa-extension/apps/api/src/sessions/slugs.ts`

Target:

- `apps/api/src/collections/tokens.ts`

Adaptations:

- Keep high-entropy URL-safe token approach.
- Rename slug/session terminology to collection token terminology.

### Contract Schemas

Source:

- `legacy-qa-extension/packages/api-contract/src/schemas.ts`
- `legacy-qa-extension/packages/api-contract/src/schemas.test.ts`

Target:

- `packages/core`

Adaptations:

- Keep validation style and anchor schema foundation.
- Replace session snapshot schema with collection/note schemas.
- Add note kind, status model, agent update schemas, changed-file link schemas, and context schemas.
- Add status rule helpers.

## Reference Only

### Human Editable Defaults

Source:

- `legacy-qa-extension/human/copy.ts`
- `legacy-qa-extension/human/theme.css`
- `legacy-qa-extension/human/ui-defaults.ts`
- `legacy-qa-extension/human/README.md`

Use:

- Reference wording and visual defaults when adapting extension UI.
- Do not preserve the old `/human` folder unless it proves useful during extension migration.

### Manual QA Site And Docs

Source:

- `legacy-qa-extension/manual-qa/*`
- `legacy-qa-extension/docs/manual-browser-qa.md`
- `legacy-qa-extension/docs/highlighter-spike.md`

Use:

- Reference for manual browser QA and highlighter tradeoffs.
- Do not copy into MVP unless a local manual QA site becomes necessary.

### Old Planning Docs

Source:

- `legacy-qa-extension/project.md`
- `legacy-qa-extension/architecture.md`
- `legacy-qa-extension/implementation.md`
- `legacy-qa-extension/plan/**`

Use:

- Reference only. Agent QA has its own approved specs.

## Discard Or Rewrite

### Immutable Sharing And Forking

Source:

- `legacy-qa-extension/apps/api/src/sessions/routes.ts`
- `legacy-qa-extension/apps/api/src/sessions/service.ts`
- `legacy-qa-extension/apps/api/src/sessions/mapper.ts`
- old session version table model

Reason:

- Agent QA uses live mutable collections, not immutable snapshots or forks.

Rewrite as:

- Collection routes.
- Human note routes.
- Constrained agent note routes.

### Old API Client

Source:

- `legacy-qa-extension/apps/extension/src/lib/api-client.ts`

Reason:

- Old client publishes, loads, and forks sessions.

Rewrite as:

- Human extension API client for create/load/update collection and notes.
- Separate agent client under `packages/agent-client`.

### Old Product Names

Source:

- Any `qa-notes`, `QaComment`, session/fork/canon naming that no longer matches the model.

Reason:

- New product identity and domain model are `agent-qa`, collection, note, agent update.

Rewrite as:

- `@agent-qa/*`
- collection/note terminology.

## Must-Remove Old Concepts

- Immutable published session snapshots.
- Fork confirmation and forked session creation.
- Canonical/newer-version indicator.
- Revision roots.
- Public slug semantics tied to session versions.
- Agent-like writes through human note routes.
- Agent edits to human note text.
- Agent visibility inside human UI for MVP.

## Follow-Up

The next implementation task is `packages/core`. It should adapt the old contract schemas and anchor data model before extension or API code is copied in depth.
