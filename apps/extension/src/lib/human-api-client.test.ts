import { describe, expect, it, vi } from 'vitest';
import type { AnchorData, CollectionWithNotes, Note } from '@agent-qa/core';
import {
  buildCollectionApiLink,
  createHostedCollection,
  createHostedNote,
  deleteHostedNote,
  loadHostedCollection,
  parseCollectionTokenInput,
  updateHostedNote,
} from './human-api-client';

const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const now = new Date().toISOString();
const anchor: AnchorData = {
  selector: 'button#save',
  domPath: [0, 1],
  tagName: 'BUTTON',
  id: 'save',
  snapshot: {
    selector: 'button#save',
    tagName: 'BUTTON',
    id: 'save',
  },
};
const note: Note = {
  id: 'note_1',
  collectionId: 'collection_1',
  kind: 'pinned',
  status: 'open',
  body: 'Move this CTA closer to the headline.',
  pageUrl: 'https://example.com/home',
  pageTitle: 'Home',
  anchor,
  createdAt: now,
  updatedAt: now,
};
const collection: CollectionWithNotes = {
  id: 'collection_1',
  token,
  label: 'Homepage QA',
  createdAt: now,
  updatedAt: now,
  notes: [note],
};
const collectionSummary = {
  id: collection.id,
  token: collection.token,
  label: collection.label,
  createdAt: collection.createdAt,
  updatedAt: collection.updatedAt,
};

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

describe('human api client', () => {
  it('parses collection tokens from tokens and links', () => {
    expect(parseCollectionTokenInput(token)).toBe(token);
    expect(parseCollectionTokenInput(`https://api.example.test/v1/collections/${token}`)).toBe(token);
    expect(parseCollectionTokenInput(`https://agent-qa.example.test/load?token=${token}`)).toBe(token);
    expect(parseCollectionTokenInput(`Open this collection: ${token}`)).toBe(token);
    expect(() => parseCollectionTokenInput('not-a-token')).toThrow('Enter a valid Agent QA token');
  });

  it('builds API collection links from token input', () => {
    expect(buildCollectionApiLink(token, 'https://api.example.test')).toBe(
      `https://api.example.test/v1/collections/${token}`,
    );
  });

  it('creates hosted collections', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ collection: collectionSummary }, { status: 201 }),
    );

    const created = await createHostedCollection('Homepage QA', {
      baseUrl: 'https://api.example.test',
      fetchImpl: fetchImpl as typeof fetch,
    });

    expect(created).toEqual(collectionSummary);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('https://api.example.test/v1/collections');
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ label: 'Homepage QA' }),
    });
  });

  it('loads hosted collections by token or link', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => jsonResponse({ collection }));

    const loaded = await loadHostedCollection(`https://api.example.test/v1/collections/${token}`, {
      baseUrl: 'https://api.example.test',
      fetchImpl: fetchImpl as typeof fetch,
    });

    expect(loaded).toEqual(collection);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(`https://api.example.test/v1/collections/${token}`);
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({ method: 'GET' });
  });

  it('creates, updates, and deletes hosted notes', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ note }, { status: 201 }))
      .mockResolvedValueOnce(jsonResponse({ note: { ...note, body: 'Updated note.' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(
      createHostedNote(
        token,
        {
          kind: 'pinned',
          body: note.body,
          page: { url: note.pageUrl, title: note.pageTitle },
          anchor,
        },
        { baseUrl: 'https://api.example.test', fetchImpl: fetchImpl as typeof fetch },
      ),
    ).resolves.toEqual(note);

    await expect(
      updateHostedNote(token, note.id, { body: 'Updated note.' }, {
        baseUrl: 'https://api.example.test',
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toMatchObject({ body: 'Updated note.' });

    await expect(
      deleteHostedNote(token, note.id, {
        baseUrl: 'https://api.example.test',
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toBeUndefined();

    expect(fetchImpl.mock.calls.map((call) => call[1]?.method)).toEqual(['POST', 'PATCH', 'DELETE']);
  });

  it('surfaces API error messages', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        {
          error: {
            code: 'collection_not_found',
            message: 'Collection not found',
          },
        },
        { status: 404, statusText: 'Not Found' },
      ),
    );

    await expect(
      loadHostedCollection(token, {
        baseUrl: 'https://api.example.test',
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: 'collection_not_found',
      message: 'Collection not found',
    });
  });
});
