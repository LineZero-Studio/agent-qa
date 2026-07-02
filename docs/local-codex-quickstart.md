# Local Codex Quickstart

Use this path when a developer wants to leave QA notes on a local or deployed app and hand them to Codex running on the developer's machine.

This workflow assumes:

- The Agent QA extension is loaded unpacked from this repo.
- The Agent QA API runs locally and stores data in Neon Postgres.
- Every QA pass creates a fresh collection token.
- Codex runs locally in the target app repo and reads notes through the Agent QA MCP server.
- The human UI shows agent status only. Implementation notes and changed files stay available to agent tooling.

## 1. Prepare Agent QA

Install and build this repo:

```sh
pnpm install
pnpm build
```

Create a Neon project, copy its Postgres connection string, and put it in `.env.local`:

```sh
DATABASE_URL=postgresql://...
AGENT_QA_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
PORT=8787
VITE_API_BASE_URL=http://localhost:8787
```

Apply migrations and start the API:

```sh
pnpm db:migrate
pnpm dev:api
```

Build the Chrome extension:

```sh
pnpm --filter @agent-qa/extension build
```

Load `apps/extension/.output/chrome-mv3` as an unpacked Chrome extension.

## 2. Create A Fresh QA Pass

Open the page you want to review, then open the Agent QA side panel.

For every QA pass:

1. Click **New collection**.
2. Add page notes or pinned notes.
3. Click **Share**.
4. Copy the fresh `aq_...` token or collection link.

Do not reuse an old token for a separate QA pass. A fresh token keeps each pass scoped and easier for the agent to reason about.

## 3. Configure The Target App Repo

From the target app repo, initialize the token for local agent tooling:

```sh
node C:/path/to/agent-qa/packages/cli/dist/index.js init --collection aq_xxx --api-url http://localhost:8787
```

This writes `.agent-qa/config.json` in the target repo. Keep `.agent-qa/` gitignored because it contains the collection token.

You can verify the handoff manually:

```sh
node C:/path/to/agent-qa/packages/cli/dist/index.js list
node C:/path/to/agent-qa/packages/cli/dist/index.js for-url "http://localhost:3000/page"
```

## 4. Connect Local Codex

Codex reads MCP servers from `~/.codex/config.toml` or a trusted project `.codex/config.toml`.

For a project-scoped setup in the target app repo, add:

```toml
[mcp_servers.agent_qa]
command = "node"
args = ["C:/path/to/agent-qa/packages/mcp/dist/server.js"]
cwd = "C:/path/to/target-app"
startup_timeout_sec = 20
tool_timeout_sec = 60
```

Restart Codex or start a new Codex session in that repo, then ask it to use Agent QA notes. The MCP server exposes only constrained agent operations:

- `get_notes_for_url`
- `list_open_notes`
- `get_note`
- `mark_attempted`
- `mark_needs_review`
- `append_implementation_note`
- `link_changed_files`

## 5. Agent Completion Loop

After Codex makes changes, it should:

1. Mark each attempted note with `mark_attempted`.
2. Link changed files with `link_changed_files`.
3. Leave the original human note body unchanged.

Reload the collection in the side panel. The human UI should show the updated status, such as **Attempted**.

## Current Limits

- Tokens are still full collection secrets. Treat them like credentials.
- External reviewer accounts, scoped reviewer permissions, token revocation, and cloud-agent provisioning are not implemented yet.
- Human UI currently shows agent status, not implementation note details or changed files.
