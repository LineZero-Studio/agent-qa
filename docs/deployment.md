# Deployment Notes

## Hosted API

The API is a Hono app with a Vercel entrypoint at `apps/api/api/[[...route]].ts`.

Required environment variables:

- `DATABASE_URL`: Neon/Postgres connection string.
- `AGENT_QA_ALLOWED_ORIGINS`: comma-separated allowed origins for extension/web callers. Leave unset only for unrestricted development.
- `PORT`: optional local API port, default `8787`.

Local development can place these values in root `.env.local`, `apps/api/.env.local`, `apps/api/.env`, or the shell.

## Database

The schema uses Drizzle migrations in `apps/api/drizzle`.

Generate migrations after schema changes:

```sh
pnpm db:generate
```

Apply migrations:

```sh
DATABASE_URL=postgresql://... pnpm db:migrate
```

## Vercel

1. Create a Vercel project pointed at this repo.
2. Set the API app root/build settings so `apps/api` is deployed.
3. Add `DATABASE_URL` and `AGENT_QA_ALLOWED_ORIGINS` in Vercel project env vars.
4. Run Drizzle migrations against the Neon database before serving real traffic.

## CORS

For local extension development, include the reviewed app origin and local dev origins, for example:

```sh
AGENT_QA_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

For production, include only origins that should call the API. The MVP token model does not authenticate users; anyone with a collection token can read and mutate that collection through human endpoints.
