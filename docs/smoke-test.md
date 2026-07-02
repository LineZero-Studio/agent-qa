# End-to-End Smoke Test

Use this before an MVP handoff to verify that human notes and agent updates stay separated.

## Prerequisites

- `pnpm install`
- A Neon Postgres database reachable through `DATABASE_URL`
- API env set in root `.env.local`, `apps/api/.env.local`, `apps/api/.env`, or the shell:
  - `DATABASE_URL=postgresql://...`
  - `AGENT_QA_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173`
- Chrome with the unpacked extension loaded from `apps/extension/.output/chrome-mv3`

## Steps

1. Run migrations:

   ```sh
   pnpm db:migrate
   ```

2. Start the API:

   ```sh
   pnpm dev:api
   ```

3. Build or run the extension:

   ```sh
   pnpm --filter @agent-qa/extension build
   ```

4. Open a local or deployed page you own, open the Agent QA side panel, create a collection, add one page note and one pinned note, then share it.
   Use a fresh collection token for each separate QA pass.

5. Initialize agent config from the shared token:

   ```sh
   pnpm --filter @agent-qa/cli agent-qa init --collection aq_xxx --api-url http://localhost:8787
   ```

6. Retrieve notes for the page URL:

   ```sh
   pnpm --filter @agent-qa/cli agent-qa for-url "https://example.com/page"
   ```

7. Mark one note attempted:

   ```sh
   pnpm --filter @agent-qa/cli agent-qa attempted note_id --body "Implemented spacing change."
   ```

8. Append an implementation note and changed file:

   ```sh
   pnpm --filter @agent-qa/cli agent-qa implementation-note note_id --body "Matched the requested layout."
   pnpm --filter @agent-qa/cli agent-qa changed-file note_id --path "app/page.tsx" --summary "Adjusted layout spacing."
   ```

9. Reload the collection in the extension with the same token.

## Expected Result

- Human note body text remains unchanged.
- Note status reflects the agent update.
- Implementation notes and changed files are separate agent metadata.
- CLI/MCP surfaces do not expose note creation, human body edits, or delete operations.
