import { describe, expect, it, vi } from 'vitest';
import type { Note } from '@agent-qa/core';
import { createApp } from '../app.js';

const env = {
  NODE_ENV: 'test',
  PORT: 8787,
  allowedOrigins: [],
};

const now = new Date().toISOString();
const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const pageNote: Note = {
  id: 'note_1',
  collectionId: 'collection_1',
  kind: 'page',
  status: 'open',
  body: 'Page feels cramped.',
  pageUrl: 'https://example.com/pricing',
  createdAt: now,
  updatedAt: now,
};

const services = {
  collections: {
    createCollection: vi.fn(),
    loadCollection: vi.fn(),
    updateCollection: vi.fn(),
  },
  notes: {
    createNote: vi.fn(async () => pageNote),
    updateNote: vi.fn(async () => ({ ...pageNote, body: 'Updated note.' })),
    deleteNote: vi.fn(async () => undefined),
  },
};

describe('human note routes', () => {
  it('creates page notes', async () => {
    const app = createApp(env, services);
    const response = await app.request(`/v1/collections/${token}/notes`, {
      method: 'POST',
      body: JSON.stringify({
        kind: 'page',
        body: 'Page feels cramped.',
        page: { url: 'https://example.com/pricing' },
      }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toEqual({ note: pageNote });
    expect(response.status).toBe(201);
    expect(services.notes.createNote).toHaveBeenCalledWith(token, {
      kind: 'page',
      body: 'Page feels cramped.',
      page: { url: 'https://example.com/pricing' },
    });
  });

  it('updates human notes', async () => {
    const app = createApp(env, services);
    const response = await app.request(`/v1/collections/${token}/notes/note_1`, {
      method: 'PATCH',
      body: JSON.stringify({ body: 'Updated note.' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      note: {
        body: 'Updated note.',
      },
    });
    expect(response.status).toBe(200);
    expect(services.notes.updateNote).toHaveBeenCalledWith(token, 'note_1', { body: 'Updated note.' });
  });

  it('deletes human notes', async () => {
    const app = createApp(env, services);
    const response = await app.request(`/v1/collections/${token}/notes/note_1`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(204);
    expect(services.notes.deleteNote).toHaveBeenCalledWith(token, 'note_1');
  });

  it('rejects invalid note create bodies', async () => {
    const app = createApp(env, services);
    const response = await app.request(`/v1/collections/${token}/notes`, {
      method: 'POST',
      body: JSON.stringify({
        kind: 'pinned',
        body: 'Missing anchor.',
        page: { url: 'https://example.com/pricing' },
      }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'validation_error',
      },
    });
    expect(response.status).toBe(400);
  });
});
