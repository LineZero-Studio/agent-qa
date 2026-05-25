import { Hono } from 'hono';
import { z } from 'zod';
import {
  agentStatusRequestSchema,
  appendImplementationNoteRequestSchema,
  collectionTokenSchema,
  idSchema,
  linkChangedFileRequestSchema,
  type AgentUpdate,
  type ChangedFileLink,
  type LinkChangedFileRequest,
  type Note,
  type NoteUrlMatch,
} from '@agent-qa/core';
import { HttpError } from '../http/errors.js';
import {
  appendImplementationNote as defaultAppendImplementationNote,
  getNote as defaultGetNote,
  getNotesForUrl as defaultGetNotesForUrl,
  linkChangedFile as defaultLinkChangedFile,
  listNotes as defaultListNotes,
  setAgentStatus as defaultSetAgentStatus,
} from './service.js';

const urlQuerySchema = z.object({
  url: z.string().url(),
});

export type AgentRouteServices = {
  listNotes: (token: string) => Promise<Note[]>;
  getNote: (token: string, noteId: string) => Promise<Note>;
  getNotesForUrl: (token: string, url: string) => Promise<NoteUrlMatch[]>;
  setAgentStatus: (
    token: string,
    noteId: string,
    input: { status: 'attempted' | 'needs_review' | 'stale'; body?: string | undefined },
  ) => Promise<AgentUpdate>;
  appendImplementationNote: (token: string, noteId: string, input: { body: string }) => Promise<AgentUpdate>;
  linkChangedFile: (token: string, noteId: string, input: LinkChangedFileRequest) => Promise<ChangedFileLink>;
};

export function createAgentRoutes(
  services: AgentRouteServices = {
    listNotes: defaultListNotes,
    getNote: defaultGetNote,
    getNotesForUrl: defaultGetNotesForUrl,
    setAgentStatus: defaultSetAgentStatus,
    appendImplementationNote: defaultAppendImplementationNote,
    linkChangedFile: defaultLinkChangedFile,
  },
) {
  const routes = new Hono();

  routes.get('/collections/:token/notes', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const notes = await services.listNotes(token);

    return c.json({ notes });
  });

  routes.get('/collections/:token/notes/by-url', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const query = urlQuerySchema.parse({ url: c.req.query('url') });
    const matches = await services.getNotesForUrl(token, query.url);

    return c.json({ requestedUrl: query.url, matches });
  });

  routes.get('/collections/:token/notes/:noteId', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));
    const note = await services.getNote(token, noteId);

    return c.json({ note });
  });

  routes.post('/collections/:token/notes/:noteId/status', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));
    const body = agentStatusRequestSchema.parse(await c.req.json());
    const update = await services.setAgentStatus(token, noteId, body);

    return c.json({ update }, 201);
  });

  routes.post('/collections/:token/notes/:noteId/implementation-notes', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));
    const body = appendImplementationNoteRequestSchema.parse(await c.req.json());
    const update = await services.appendImplementationNote(token, noteId, body);

    return c.json({ update }, 201);
  });

  routes.post('/collections/:token/notes/:noteId/changed-files', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));
    const body = linkChangedFileRequestSchema.parse(await c.req.json());
    const changedFile = await services.linkChangedFile(token, noteId, body);

    return c.json({ changedFile }, 201);
  });

  return routes;
}

function parseCollectionToken(value: string | undefined) {
  const token = collectionTokenSchema.safeParse(value);

  if (!token.success) {
    throw new HttpError(400, 'invalid_collection_token', 'Invalid collection token', token.error.issues);
  }

  return token.data;
}

function parseNoteId(value: string | undefined) {
  const noteId = idSchema.safeParse(value);

  if (!noteId.success) {
    throw new HttpError(400, 'invalid_note_id', 'Invalid note ID', noteId.error.issues);
  }

  return noteId.data;
}
