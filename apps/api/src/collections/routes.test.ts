import { describe, expect, it } from 'vitest';
import type { Collection, CollectionWithNotes } from '@agent-qa/core';
import { createApp } from '../app.js';

const env = {
  NODE_ENV: 'test',
  PORT: 8787,
  allowedOrigins: [],
};

const now = new Date().toISOString();
const collection: Collection = {
  id: 'collection_1',
  token: 'aq_abcdefghijklmnopqrstuvwxyz',
  label: 'Homepage QA',
  createdAt: now,
  updatedAt: now,
};

const collectionWithNotes: CollectionWithNotes = {
  ...collection,
  notes: [],
};

describe('collection routes', () => {
  it('creates collections', async () => {
    const app = createApp(env, {
      collections: {
        createCollection: async (input) => ({ ...collection, label: input.label }),
        loadCollection: async () => collectionWithNotes,
        updateCollection: async () => collection,
      },
    });

    const response = await app.request('/v1/collections', {
      method: 'POST',
      body: JSON.stringify({ label: 'Pricing QA' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      collection: {
        label: 'Pricing QA',
      },
    });
    expect(response.status).toBe(201);
  });

  it('loads collections by token', async () => {
    const app = createApp(env, {
      collections: {
        createCollection: async () => collection,
        loadCollection: async () => collectionWithNotes,
        updateCollection: async () => collection,
      },
    });

    const response = await app.request(`/v1/collections/${collection.token}`);

    await expect(response.json()).resolves.toEqual({
      collection: collectionWithNotes,
    });
    expect(response.status).toBe(200);
  });

  it('rejects invalid collection tokens', async () => {
    const app = createApp(env, {
      collections: {
        createCollection: async () => collection,
        loadCollection: async () => collectionWithNotes,
        updateCollection: async () => collection,
      },
    });

    const response = await app.request('/v1/collections/not-a-token');

    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'invalid_collection_token',
      },
    });
    expect(response.status).toBe(400);
  });

  it('updates collection labels', async () => {
    const app = createApp(env, {
      collections: {
        createCollection: async () => collection,
        loadCollection: async () => collectionWithNotes,
        updateCollection: async (_token, input) => ({ ...collection, label: input.label ?? collection.label }),
      },
    });

    const response = await app.request(`/v1/collections/${collection.token}`, {
      method: 'PATCH',
      body: JSON.stringify({ label: 'Updated QA' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      collection: {
        label: 'Updated QA',
      },
    });
    expect(response.status).toBe(200);
  });
});
