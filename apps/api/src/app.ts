import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createAgentRoutes, type AgentRouteServices } from './agent/routes.js';
import { createCollectionRoutes, type CollectionRouteServices } from './collections/routes.js';
import type { ApiEnv } from './env.js';
import { loadEnv } from './env.js';
import { sendError } from './http/errors.js';
import { createHumanNoteRoutes, type HumanNoteRouteServices } from './notes/routes.js';

export type AppServices = {
  agent?: AgentRouteServices;
  collections?: CollectionRouteServices;
  notes?: HumanNoteRouteServices;
};

export function createApp(env: ApiEnv = loadEnv(), services: AppServices = {}) {
  const app = new Hono();

  app.use(
    '*',
    cors({
      origin(origin) {
        if (!origin) return null;
        if (env.allowedOrigins.length === 0) return origin;
        return env.allowedOrigins.includes(origin) ? origin : null;
      },
    }),
  );

  app.get('/v1/health', (c) =>
    c.json({
      ok: true,
      service: 'agent-qa-api',
    }),
  );

  app.route('/v1/collections', createCollectionRoutes(services.collections));
  app.route('/v1/collections/:token/notes', createHumanNoteRoutes(services.notes));
  app.route('/v1/agent', createAgentRoutes(services.agent));

  app.notFound((c) =>
    c.json(
      {
        error: {
          code: 'not_found',
          message: 'Route not found',
        },
      },
      404,
    ),
  );

  app.onError((error, c) => sendError(c, error));

  return app;
}

export const app = createApp();
