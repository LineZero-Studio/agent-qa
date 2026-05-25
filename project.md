# Agent QA Project Spec

## Objective

Build a QA note capture and agent handoff system that lets a human reviewer leave clear browser-based notes on owned web pages, then lets a coding agent retrieve those notes, understand the page context, and report implementation attempts without editing the original human feedback.

## Core Promise

Turn human QA notes into structured, page-aware instructions that agents can reliably use when fixing UI issues.

## Primary MVP Users

- Human reviewer: a project owner or non-coding designer teammate who reviews a local or deployed web page and leaves QA notes.
- Coding agent: an agent working in the codebase that reads QA notes, attempts fixes, and appends implementation status/context.

The MVP optimizes for the handoff from human QA capture to agent implementation accuracy.

## Primary Workflow

1. A human reviewer opens a local dev site or deployed site they own.
2. The reviewer starts or loads a named QA note collection.
3. The reviewer leaves pinned element notes or unattached page notes.
4. Before the first share, notes may be kept as a local draft.
5. After sharing, the collection is stored behind a secret hosted link/token and remains live mutable.
6. The reviewer asks an agent to fix the notes.
7. The agent retrieves notes through constrained local tooling.
8. The agent attempts fixes in the codebase.
9. The agent appends implementation notes, changed-file links, and an allowed status update.
10. A human later verifies or closes the notes.

## MVP Scope

The MVP must support:

- Chrome-based human capture UX.
- Reusing the existing `legacy-qa-extension` capture experience where practical.
- Creating a named note collection label.
- Creating pinned notes attached to page elements.
- Creating unattached page notes.
- Showing pins on matched page elements.
- Showing unattached page notes in the sidebar above pinned/page-positioned notes.
- Showing all notes in a sidebar.
- Editing human-authored notes from the capture UI.
- Deleting human-authored notes from the capture UI.
- Re-anchoring pinned notes when the reviewer chooses a new element.
- Keeping stale or unmatched notes readable.
- Local draft behavior before first share.
- Hosted autosave behavior after first share.
- Sharing/loading a collection through a secret link or secret collection token.
- One secret token/link with full read/write collection access for MVP.
- Live mutable shared collections.
- Notes for local dev sites and deployed sites owned by the user.
- URL lookup by exact URL first.
- Same path/query fallback inside the same collection for localhost/deployed parity.
- Agent note access through constrained local MCP/tools.
- A thin CLI over the same constrained client for debugging/manual use.
- Agent read operations for notes and notes by URL/page.
- Agent append operations for implementation notes and changed-file links.
- Agent status updates only within allowed agent statuses.

## Note Types

The MVP supports two human-authored note types:

- Pinned element note: attached to a captured page element anchor.
- Unattached page note: attached to the page/URL but not to a specific element.

Pinned notes should retain enough anchor information to try to match the same element later.

Unattached page notes should remain visible in the sidebar and should not require page overlay placement.

## Status Model

MVP statuses:

- `open`
- `attempted`
- `needs_review`
- `verified`
- `wont_fix`
- `stale`

Default status is `open`.

Agent-allowed statuses:

- `attempted`
- `needs_review`
- `stale` when produced by supported tooling or mismatch detection

Human-only statuses:

- `verified`
- `wont_fix`

Agents must not mark notes as verified or wont-fix.

## Human Authorship Rules

Human-authored note text remains separate from agent-authored implementation notes.

The capture UI may edit and delete human-authored notes.

Agents must not:

- Create human QA notes.
- Edit human note text.
- Delete human notes.
- Mark notes `verified`.
- Mark notes `wont_fix`.

Agents may:

- Read notes.
- Retrieve notes for a URL/page.
- Append implementation notes.
- Link changed files.
- Mark notes as `attempted` or `needs_review`.
- Mark or surface stale state when supported by tooling.

## Sharing And Collection Lifecycle

A note collection has a human-readable label, not a formal review-session lifecycle in MVP.

Before first share:

- The extension may keep a local draft.
- The reviewer can continue editing without hosted persistence.

After first share:

- The collection is hosted.
- The collection is live mutable.
- The same secret link/token reflects future human edits.
- Hosted autosave should keep the shared collection current.

MVP sharing uses one unguessable secret token/link that grants full collection access.

Accounts, roles, and permission management are out of scope.

## URL Behavior

Each note stores the captured exact URL.

Lookups should prioritize exact URL matches.

Within the same collection, tools may also offer same path/query fallback to help match local and deployed versions of the same route without project configuration.

Examples:

- Exact: `https://staging.example.com/pricing`
- Fallback candidate: `http://localhost:3000/pricing`

The fallback should be visible as fallback behavior so users and agents do not confuse it with an exact match.

## Optional Context Capture

The product should leave room for optional context capture, but this is deferrable in v1.

Potential context types:

- Screenshot at note time.
- DOM/text snapshot.
- Element bounding box and viewport metadata.
- Console errors.
- Network failures.

If included, context capture should be controlled by a reviewer toggle.

## Explicit Non-Goals

The MVP must not include:

- User accounts.
- Team workspaces.
- Role permissions.
- Billing.
- Public dashboards.
- Required hosted install/share landing pages.
- Comment replies.
- Visual diffs.
- Video recording.
- Jira, Linear, Slack, Notion, or other external integrations.
- Agent creation of QA notes.
- Agent editing of human note text.
- Agent direct hosted writes outside constrained local tooling.
- Human-facing display of agent implementation notes, unless explicitly added later.

## Success Criteria

The MVP succeeds if:

- A non-coding designer can leave useful page QA notes without touching code.
- A reviewer can capture both pinned and unattached notes on local or deployed owned sites.
- A shared collection can be loaded later from a secret link/token.
- An agent can retrieve relevant notes for a page and understand the page context well enough to attempt fixes.
- Agent updates are constrained to implementation metadata and allowed statuses.
- A human can tell which notes were attempted and still needs review.

## Product Risks

- Chrome extension reuse may carry old team-sharing assumptions that need to be removed or reshaped.
- Same path/query URL fallback can create false positives if different environments diverge.
- Hosted secret-link access is simple but provides no protection if a link leaks.
- Optional context capture may add storage and privacy complexity.
- Agent implementation notes are hidden from human UI in MVP, which may reduce human review visibility unless surfaced elsewhere.

## Open Questions For Later Specs

- Whether context capture belongs in v1 or a later milestone.
- Exact hosted storage technology.
- Exact API shape.
- Exact MCP/tool shape.
- Whether the new project should be built by modifying `legacy-qa-extension`, copying reusable code, or extracting packages.
- How to handle concurrent edits to a live mutable collection.
- How to package local MCP/tooling for agent use.
