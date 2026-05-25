# Agent Plan

## Objective

Create a collaborative project specification for Agent QA: a Chrome-based human QA capture workflow with hosted note sharing and constrained agent access for acting on those notes.

## Working Rules

- Complete specs in the required order.
- Ask discovery questions before locking product, architecture, implementation, or task sequencing decisions.
- Let the user make architectural decisions.
- Do not assume implementation choices when they materially affect architecture, data ownership, storage, extension behavior, security, agent permissions, deployment, or user experience.
- Keep each spec focused on decisions already made or explicitly approved.

## Spec Sequence

1. `project.md` - Project Idea Solidification
2. `architecture.md` - Architecture Spec
3. `implementation.md` - Implementation Spec
4. `plan/[epic]/[story].md` - Task Sequencing Specs, one file per story or implementation task

## Collaboration Gates

### Gate 1: Project Discovery

Ask clarifying questions to identify product unknowns, user experience edge cases, agent behavior boundaries, sharing expectations, data ownership expectations, prototype constraints, and MVP boundaries.

Proceed to `project.md` only after the user answers or explicitly defers those questions.

### Gate 2: Architecture Decisions

Present architecture decision points as questions with tradeoffs.

Proceed to `architecture.md` only after the user chooses the architecture direction.

### Gate 3: Implementation Detail

Ask for or confirm implementation preferences that remain after architecture is chosen.

Proceed to `implementation.md` only after those details are resolved or deferred.

### Gate 4: Task Sequencing

Break implementation into ordered epics and task specs.

Proceed to `plan/[epic]/[story].md` files after the user approves the implementation spec direction.

## Current Status

- Requirements discovery started.
- Human reviewers identified as a project owner and a non-coding designer teammate.
- Chrome extension capture UX selected for MVP reuse.
- Hosted secret-link sharing selected for MVP.
- Shared note collections should be live mutable collections after sharing.
- MVP secret access model is one collection token/link with full read/write access.
- Save model is hybrid: local draft before first share, hosted autosave after a collection is shared.
- Agent access is constrained through local MCP/tools plus a thin CLI over the same client, not direct hosted writes.
- URL matching is exact URL first with same path/query fallback inside the same collection for localhost/deployed parity.
- `project.md` drafted and approved.
- Architecture decision: build in `agent-qa` as the new repo and copy/adapt reusable modules from `legacy-qa-extension`.
- Architecture decision: use a `pnpm` monorepo with apps for extension/API and packages for core, agent client, MCP, and CLI.
- Architecture decision: use Hono on Vercel with Neon/Postgres and Drizzle for hosted API/storage.
- Architecture decision: use hybrid storage with relational collections/notes/agent updates/changed files and JSON anchor/context fields.
- Architecture decision: reuse WXT React side-panel extension architecture with content script, Shadow DOM overlay, and chrome.storage.local draft recovery.
- Architecture decision: agent tooling reads repo-local `.agent-qa/config.json` with environment variable overrides.
- Architecture decision: hosted API exposes human/full-edit endpoints and constrained agent append/status endpoints even though MVP uses one full-access token.
- Architecture decision: include optional note `context` JSON placeholder only; defer screenshot/blob storage and full context capture.
- `architecture.md` drafted and approved.
- Implementation decision: use `@agent-qa/*` package names for new packages/apps.
- Implementation decision: build contract-first, then thin end-to-end vertical slices before deepening extension capture behavior.
- Implementation decision: v1 context capture stores cheap element/page context such as bounds, viewport, and text snapshots; screenshots/console/network are deferred.
- Implementation decision: copy/adapt the old extension app source/tests/config, then remove fork/version assumptions and adapt to the new core contract.
- Implementation decision: use Vitest for core/API/agent-client/unit tests, adapt old extension tests, smoke-test MCP handlers, and defer full extension E2E until the MVP is stable.
- Implementation decision: provide a CLI init command for `.agent-qa/config.json`; extension share UI may later show the matching command/snippet.
- `implementation.md` drafted and approved.
- Task sequencing specs created under `plan/[epic]/[story].md`.
- Foundation tasks completed through core contract, URL matching, and test infrastructure.
- Backend tasks completed through API scaffold, database schema, collection routes, human note routes, agent note routes, and API contract tests.
- Extension shell copied/adapted from `legacy-qa-extension` and verified with WXT build.
- Extension model migration completed with draft collection/pinned note state and old session/fork files removed.
- Extension human API client completed with hosted collection/note calls, token/link parsing, response validation, and mocked-fetch tests.
- Local draft share/load completed: saved drafts restore, share creates hosted collections/notes, load accepts token/link, and the load page seeds active-tab pending load.
- Page notes sidebar completed: unattached notes can be added, edited, deleted, displayed above pinned notes, saved in drafts, and persisted through hosted note calls after share/load.
- Pinned note capture verified against the new collection model: modifier-click capture, anchors, pins, duplicate prevention, and unmatched sidebar visibility are covered by adapted tests/build.
- Hosted autosave completed for note create/edit/delete, re-anchor, and pin moves using targeted note API calls with visible save/error status.
- Re-anchor/stale handling completed: unmatched pinned notes remain visible without pins, can enter re-anchor mode, and new anchors persist locally or through hosted autosave.
- Minimal context capture completed: page and pinned notes can carry viewport/device/captured-at context, pinned notes include element bounds/text snapshots when available, and context flows to hosted note payloads.
- Agent config resolution completed in `@agent-qa/agent-client`: `.agent-qa/config.json` lookup, env overrides, validation, and setup-oriented errors are covered by tests.
- Agent client operations completed: constrained note reads, URL matches, status helpers, implementation notes, changed-file links, response validation, and human-only status rejection are covered by mocked-fetch tests.
- CLI init and commands completed: `agent-qa init`, list/read/for-url, attempted/needs-review, implementation-note, and changed-file commands route through the constrained client and have command tests.
- MCP tool handlers completed as a transport-independent layer over the constrained agent client, with schemas and direct handler smoke tests for all MVP tools.
- Verification/dev UX docs completed: smoke workflow, manual QA checklist, README updates, and deployment notes are in `docs/`.
- End-to-end smoke completed against the configured database: API routes, CLI, agent client, URL matching, attempted status, implementation note, changed-file link, reload, and human note body preservation passed.
- Next step: run browser/manual extension QA from `docs/manual-qa-checklist.md` in Chrome.
