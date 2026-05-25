import { Hono } from 'hono';
import {
  collectionTokenSchema,
  createNoteRequestSchema,
  idSchema,
  updateNoteRequestSchema,
  type CreateNoteRequest,
  type Note,
  type UpdateNoteRequest,
} from '@agent-qa/core';
import { HttpError } from '../http/errors.js';
import {
  createNote as defaultCreateNote,
  deleteNote as defaultDeleteNote,
  updateNote as defaultUpdateNote,
} from './service.js';

export type HumanNoteRouteServices = {
  createNote: (token: string, input: CreateNoteRequest) => Promise<Note>;
  updateNote: (token: string, noteId: string, input: UpdateNoteRequest) => Promise<Note>;
  deleteNote: (token: string, noteId: string) => Promise<void>;
};

export function createHumanNoteRoutes(
  services: HumanNoteRouteServices = {
    createNote: defaultCreateNote,
    updateNote: defaultUpdateNote,
    deleteNote: defaultDeleteNote,
  },
) {
  const routes = new Hono();

  routes.post('/', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const body = createNoteRequestSchema.parse(await c.req.json());
    const note = await services.createNote(token, body);

    return c.json({ note }, 201);
  });

  routes.patch('/:noteId', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));
    const body = updateNoteRequestSchema.parse(await c.req.json());
    const note = await services.updateNote(token, noteId, body);

    return c.json({ note });
  });

  routes.delete('/:noteId', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const noteId = parseNoteId(c.req.param('noteId'));

    await services.deleteNote(token, noteId);

    return c.body(null, 204);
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
