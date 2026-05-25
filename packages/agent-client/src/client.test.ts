import { describe, expect, it, vi } from 'vitest';
import type { AgentUpdate, ChangedFileLink, Note } from '@agent-qa/core';
import { createAgentQaClient } from './index.js';

const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const now = new Date().toISOString();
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
const attemptedUpdate: AgentUpdate = {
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

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

function createClient(fetchImpl: ReturnType<typeof vi.fn>) {
  return createAgentQaClient({
    apiUrl: 'https://api.example.test',
    collectionToken: token,
    fetchImpl: fetchImpl as typeof fetch,
  });
}

describe('agent qa client operations', () => {
  it('lists and filters open notes', async () => {
    const closedNote = { ...note, id: 'note_2', status: 'verified' as const };
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ notes: [note, closedNote] }),
    );
    const client = createClient(fetchImpl);

    await expect(client.listNotes()).resolves.toEqual([note, closedNote]);
    await expect(client.listOpenNotes()).resolves.toEqual([note]);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(`https://api.example.test/v1/agent/collections/${token}/notes`);
  });

  it('gets a single note', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => jsonResponse({ note }));
    const client = createClient(fetchImpl);

    await expect(client.getNote(note.id)).resolves.toEqual(note);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      `https://api.example.test/v1/agent/collections/${token}/notes/${note.id}`,
    );
  });

  it('gets notes for a URL with match metadata', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ requestedUrl: note.pageUrl, matches: [{ note, match: 'exact' }] }),
    );
    const client = createClient(fetchImpl);

    await expect(client.getNotesForUrl(note.pageUrl)).resolves.toEqual([{ note, match: 'exact' }]);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain('/notes/by-url?url=');
  });

  it('marks agent-allowed statuses through named helpers', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ update: attemptedUpdate }, { status: 201 }),
    );
    const client = createClient(fetchImpl);

    await expect(client.markAttempted(note.id, 'Adjusted spacing.')).resolves.toEqual(attemptedUpdate);
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ status: 'attempted', body: 'Adjusted spacing.' }),
    });
  });

  it('rejects human-only statuses before calling the API', async () => {
    const fetchImpl = vi.fn();
    const client = createClient(fetchImpl);

    await expect(client.setAgentStatus(note.id, 'verified' as never)).rejects.toThrow('Agents cannot set note status');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('appends implementation notes and links changed files', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ update: { ...attemptedUpdate, status: undefined } }, { status: 201 }))
      .mockResolvedValueOnce(jsonResponse({ changedFile }, { status: 201 }));
    const client = createClient(fetchImpl);

    await expect(client.appendImplementationNote(note.id, 'Adjusted spacing.')).resolves.toMatchObject({
      body: 'Adjusted spacing.',
    });
    await expect(client.linkChangedFile(note.id, { path: changedFile.path })).resolves.toEqual(changedFile);

    expect(fetchImpl.mock.calls.map((call) => String(call[0]))).toEqual([
      `https://api.example.test/v1/agent/collections/${token}/notes/${note.id}/implementation-notes`,
      `https://api.example.test/v1/agent/collections/${token}/notes/${note.id}/changed-files`,
    ]);
  });

  it('surfaces API errors', async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse(
        {
          error: {
            code: 'note_not_found',
            message: 'Note not found',
          },
        },
        { status: 404 },
      ),
    );
    const client = createClient(fetchImpl);

    await expect(client.getNote(note.id)).rejects.toMatchObject({
      status: 404,
      code: 'note_not_found',
      message: 'Note not found',
    });
  });
});
