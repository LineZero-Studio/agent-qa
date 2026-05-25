import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

const env = {
  NODE_ENV: 'test',
  PORT: 8787,
  allowedOrigins: [],
};

describe('api app', () => {
  it('responds to health checks', async () => {
    const app = createApp(env);
    const response = await app.request('/v1/health');

    await expect(response.json()).resolves.toEqual({
      ok: true,
      service: 'agent-qa-api',
    });
    expect(response.status).toBe(200);
  });

  it('returns structured not-found errors', async () => {
    const app = createApp(env);
    const response = await app.request('/missing');

    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'not_found',
        message: 'Route not found',
      },
    });
    expect(response.status).toBe(404);
  });
});
