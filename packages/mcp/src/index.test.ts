import { describe, expect, it, vi } from 'vitest';
import type { AgentQaClient } from '@agent-qa/agent-client';
import type { AgentUpdate, ChangedFileLink, Note } from '@agent-qa/core';
import { callAgentQaMcpTool, createAgentQaMcpTools } from './index.js';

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
const update: AgentUpdate = {
  id: 'update_1',
  noteId: note.id,
  status: 'attempted',
  body: 'Adjusted spacing.',
  createdAt: now,
};
const implementationUpdate: AgentUpdate = {
  id: 'update_2',
  noteId: note.id,
  body: 'Adjusted spacing.',
  createdAt: now,
};
const changedFile: ChangedFileLink = {
  id: 'file_1',
  noteId: note.id,
  path: 'app/pricing/page.tsx',
  createdAt: now,
};

function createClient(): AgentQaClient {
  return {
    listNotes: vi.fn(async () => [note]),
    listOpenNotes: vi.fn(async () => [note]),
    getNote: vi.fn(async () => note),
    getNotesForUrl: vi.fn(async () => [{ note, match: 'exact' as const }]),
    setAgentStatus: vi.fn(async () => update),
    markAttempted: vi.fn(async () => update),
    markNeedsReview: vi.fn(async () => ({ ...update, status: 'needs_review' as const })),
    markStale: vi.fn(async () => ({ ...update, status: 'stale' as const })),
    appendImplementationNote: vi.fn(async () => implementationUpdate),
    linkChangedFile: vi.fn(async () => changedFile),
    linkChangedFiles: vi.fn(async () => [changedFile]),
  };
}

describe('agent qa mcp tools', () => {
  it('defines only constrained agent tools', () => {
    const names = createAgentQaMcpTools({ client: createClient() }).map((tool) => tool.name);

    expect(names).toEqual([
      'get_notes_for_url',
      'list_open_notes',
      'get_note',
      'mark_attempted',
      'mark_needs_review',
      'append_implementation_note',
      'link_changed_files',
    ]);
    expect(names).not.toContain('create_note');
    expect(names).not.toContain('delete_note');
  });

  it('calls URL match and read handlers', async () => {
    const client = createClient();

    await expect(callAgentQaMcpTool('get_notes_for_url', { url: note.pageUrl }, { client })).resolves.toEqual([
      { note, match: 'exact' },
    ]);
    await expect(callAgentQaMcpTool('get_note', { noteId: note.id }, { client })).resolves.toEqual(note);

    expect(client.getNotesForUrl).toHaveBeenCalledWith(note.pageUrl);
    expect(client.getNote).toHaveBeenCalledWith(note.id);
  });

  it('calls mutation handlers through constrained client methods', async () => {
    const client = createClient();

    await expect(
      callAgentQaMcpTool('mark_attempted', { noteId: note.id, body: 'Adjusted spacing.' }, { client }),
    ).resolves.toEqual(update);
    await expect(
      callAgentQaMcpTool('append_implementation_note', { noteId: note.id, body: 'Adjusted spacing.' }, { client }),
    ).resolves.toMatchObject({ body: 'Adjusted spacing.' });
    await expect(
      callAgentQaMcpTool('link_changed_files', { noteId: note.id, files: [{ path: changedFile.path }] }, { client }),
    ).resolves.toEqual([changedFile]);

    expect(client.markAttempted).toHaveBeenCalledWith(note.id, 'Adjusted spacing.');
    expect(client.appendImplementationNote).toHaveBeenCalledWith(note.id, 'Adjusted spacing.');
    expect(client.linkChangedFiles).toHaveBeenCalledWith(note.id, [{ path: changedFile.path }]);
  });

  it('rejects missing required fields', async () => {
    await expect(callAgentQaMcpTool('get_note', {}, { client: createClient() })).rejects.toMatchObject({
      code: 'invalid_tool_input',
    });
    await expect(
      callAgentQaMcpTool('link_changed_files', { noteId: note.id, files: [] }, { client: createClient() }),
    ).rejects.toMatchObject({
      code: 'invalid_tool_input',
    });
  });
});
