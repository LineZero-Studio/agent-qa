import { describe, expect, it, vi } from 'vitest';
import type { AgentUpdate, ChangedFileLink, Note } from '@agent-qa/core';
import { createApp } from '../app.js';

const env = {
  NODE_ENV: 'test',
  PORT: 8787,
  allowedOrigins: [],
};

const now = new Date().toISOString();
const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const note: Note = {
  id: 'note_1',
  collectionId: 'collection_1',
  kind: 'page',
  status: 'open',
  body: 'Page feels cramped.',
  pageUrl: 'https://example.com/pricing',
  createdAt: now,
  updatedAt: now,
};

const update: AgentUpdate = {
  id: 'update_1',
  noteId: note.id,
  status: 'attempted',
  body: 'Adjusted spacing.',
  createdAt: now,
};

const changedFile: ChangedFileLink = {
  id: 'file_1',
  noteId: note.id,
  path: 'app/pricing/page.tsx',
  createdAt: now,
};

function createTestApp() {
  return createApp(env, {
    agent: {
      listNotes: vi.fn(async () => [note]),
      getNote: vi.fn(async () => note),
      getNotesForUrl: vi.fn(async () => [{ note, match: 'exact' as const }]),
      setAgentStatus: vi.fn(async () => update),
      appendImplementationNote: vi.fn(async () => ({ ...update, status: undefined })),
      linkChangedFile: vi.fn(async () => changedFile),
    },
  });
}

describe('agent routes', () => {
  it('lists notes', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes`);

    await expect(response.json()).resolves.toEqual({ notes: [note] });
    expect(response.status).toBe(200);
  });

  it('gets notes by url with match metadata', async () => {
    const app = createTestApp();
    const response = await app.request(
      `/v1/agent/collections/${token}/notes/by-url?url=${encodeURIComponent(note.pageUrl)}`,
    );

    await expect(response.json()).resolves.toEqual({
      requestedUrl: note.pageUrl,
      matches: [{ note, match: 'exact' }],
    });
    expect(response.status).toBe(200);
  });

  it('rejects invalid url queries', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/by-url?url=not-a-url`);

    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'validation_error',
      },
    });
    expect(response.status).toBe(400);
  });

  it('gets one note', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}`);

    await expect(response.json()).resolves.toEqual({ note });
    expect(response.status).toBe(200);
  });

  it('marks agent-allowed statuses', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'attempted', body: 'Adjusted spacing.' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toEqual({ update });
    expect(response.status).toBe(201);
  });

  it('rejects human-only statuses', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'verified' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'validation_error',
      },
    });
    expect(response.status).toBe(400);
  });

  it('appends implementation notes', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/implementation-notes`, {
      method: 'POST',
      body: JSON.stringify({ body: 'Adjusted spacing.' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toMatchObject({
      update: {
        body: 'Adjusted spacing.',
      },
    });
    expect(response.status).toBe(201);
  });

  it('links changed files', async () => {
    const app = createTestApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/changed-files`, {
      method: 'POST',
      body: JSON.stringify({ path: 'app/pricing/page.tsx' }),
      headers: { 'content-type': 'application/json' },
    });

    await expect(response.json()).resolves.toEqual({ changedFile });
    expect(response.status).toBe(201);
  });
});
