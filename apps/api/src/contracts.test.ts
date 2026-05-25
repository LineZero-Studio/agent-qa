import { describe, expect, it, vi } from 'vitest';
import {
  agentNotesForUrlResponseSchema,
  agentUpdateResponseSchema,
  changedFileResponseSchema,
  collectionResponseSchema,
  collectionWithNotesResponseSchema,
  noteResponseSchema,
  type AgentUpdate,
  type ChangedFileLink,
  type Collection,
  type CollectionWithNotes,
  type Note,
} from '@agent-qa/core';
import { createApp } from './app.js';

const env = {
  NODE_ENV: 'test',
  PORT: 8787,
  allowedOrigins: [],
};

const now = new Date().toISOString();
const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const collection: Collection = {
  id: 'collection_1',
  token,
  label: 'Homepage QA',
  createdAt: now,
  updatedAt: now,
};
const note: Note = {
  id: 'note_1',
  collectionId: collection.id,
  kind: 'page',
  status: 'open',
  body: 'Page feels cramped.',
  pageUrl: 'https://example.com/pricing',
  createdAt: now,
  updatedAt: now,
};
const collectionWithNotes: CollectionWithNotes = {
  ...collection,
  notes: [note],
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

function createContractApp() {
  return createApp(env, {
    agent: {
      listNotes: vi.fn(async () => [note]),
      getNote: vi.fn(async () => note),
      getNotesForUrl: vi.fn(async () => [{ note, match: 'exact' as const }]),
      setAgentStatus: vi.fn(async () => update),
      appendImplementationNote: vi.fn(async () => update),
      linkChangedFile: vi.fn(async () => changedFile),
    },
    collections: {
      createCollection: vi.fn(async () => collection),
      loadCollection: vi.fn(async () => collectionWithNotes),
      updateCollection: vi.fn(async () => collection),
    },
    notes: {
      createNote: vi.fn(async () => note),
      updateNote: vi.fn(async () => note),
      deleteNote: vi.fn(async () => undefined),
    },
  });
}

describe('api contract responses', () => {
  it('returns parseable collection responses', async () => {
    const app = createContractApp();
    const response = await app.request('/v1/collections', {
      method: 'POST',
      body: JSON.stringify({ label: collection.label }),
      headers: { 'content-type': 'application/json' },
    });

    expect(collectionResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('returns parseable collection-with-notes responses', async () => {
    const app = createContractApp();
    const response = await app.request(`/v1/collections/${token}`);

    expect(collectionWithNotesResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('returns parseable note responses', async () => {
    const app = createContractApp();
    const response = await app.request(`/v1/collections/${token}/notes`, {
      method: 'POST',
      body: JSON.stringify({
        kind: 'page',
        body: note.body,
        page: { url: note.pageUrl },
      }),
      headers: { 'content-type': 'application/json' },
    });

    expect(noteResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('returns parseable agent url match responses', async () => {
    const app = createContractApp();
    const response = await app.request(
      `/v1/agent/collections/${token}/notes/by-url?url=${encodeURIComponent(note.pageUrl)}`,
    );

    expect(agentNotesForUrlResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('returns parseable agent update responses', async () => {
    const app = createContractApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'attempted', body: update.body }),
      headers: { 'content-type': 'application/json' },
    });

    expect(agentUpdateResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('returns parseable changed-file responses', async () => {
    const app = createContractApp();
    const response = await app.request(`/v1/agent/collections/${token}/notes/${note.id}/changed-files`, {
      method: 'POST',
      body: JSON.stringify({ path: changedFile.path }),
      headers: { 'content-type': 'application/json' },
    });

    expect(changedFileResponseSchema.safeParse(await response.json()).success).toBe(true);
  });
});
