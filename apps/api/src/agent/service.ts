import { and, eq } from 'drizzle-orm';
import {
  filterUrlMatches,
  type AgentAllowedStatus,
  type AgentUpdate,
  type ChangedFileLink,
  type LinkChangedFileRequest,
  type Note,
  type NoteUrlMatch,
} from '@agent-qa/core';
import { mapNote } from '../collections/mapper.js';
import { getDb } from '../db/client.js';
import { agentUpdates, changedFiles, collections, notes } from '../db/schema.js';
import { HttpError } from '../http/errors.js';
import { mapAgentUpdate, mapChangedFile } from './mapper.js';

async function findCollectionId(token: string) {
  const [collection] = await getDb()
    .select({ id: collections.id })
    .from(collections)
    .where(eq(collections.token, token))
    .limit(1);

  if (!collection) {
    throw new HttpError(404, 'collection_not_found', 'Collection not found');
  }

  return collection.id;
}

async function findNoteRecord(token: string, noteId: string) {
  const collectionId = await findCollectionId(token);
  const [record] = await getDb()
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.collectionId, collectionId)))
    .limit(1);

  if (!record) {
    throw new HttpError(404, 'note_not_found', 'Note not found');
  }

  return { collectionId, record };
}

export async function listNotes(token: string): Promise<Note[]> {
  const collectionId = await findCollectionId(token);
  const records = await getDb().select().from(notes).where(eq(notes.collectionId, collectionId));

  return records.map(mapNote);
}

export async function getNote(token: string, noteId: string): Promise<Note> {
  const { record } = await findNoteRecord(token, noteId);

  return mapNote(record);
}

export async function getNotesForUrl(token: string, url: string): Promise<NoteUrlMatch[]> {
  const allNotes = await listNotes(token);

  return filterUrlMatches(url, allNotes).map(({ note, match }) => ({ note, match }));
}

export async function setAgentStatus(
  token: string,
  noteId: string,
  input: { status: AgentAllowedStatus; body?: string | undefined },
): Promise<AgentUpdate> {
  const { collectionId } = await findNoteRecord(token, noteId);
  const now = new Date();

  await getDb()
    .update(notes)
    .set({
      status: input.status,
      updatedAt: now,
    })
    .where(and(eq(notes.id, noteId), eq(notes.collectionId, collectionId)));

  const [record] = await getDb()
    .insert(agentUpdates)
    .values({
      noteId,
      status: input.status,
      body: input.body,
    })
    .returning();

  await touchCollection(collectionId, now);

  if (!record) {
    throw new HttpError(500, 'agent_update_failed', 'Failed to create agent update');
  }

  return mapAgentUpdate(record);
}

export async function appendImplementationNote(
  token: string,
  noteId: string,
  input: { body: string },
): Promise<AgentUpdate> {
  const { collectionId } = await findNoteRecord(token, noteId);
  const [record] = await getDb()
    .insert(agentUpdates)
    .values({
      noteId,
      body: input.body,
    })
    .returning();

  await touchCollection(collectionId, new Date());

  if (!record) {
    throw new HttpError(500, 'agent_update_failed', 'Failed to create agent update');
  }

  return mapAgentUpdate(record);
}

export async function linkChangedFile(
  token: string,
  noteId: string,
  input: LinkChangedFileRequest,
): Promise<ChangedFileLink> {
  const { collectionId } = await findNoteRecord(token, noteId);
  const [record] = await getDb()
    .insert(changedFiles)
    .values({
      noteId,
      path: input.path,
      line: input.line,
      summary: input.summary,
    })
    .returning();

  await touchCollection(collectionId, new Date());

  if (!record) {
    throw new HttpError(500, 'changed_file_link_failed', 'Failed to link changed file');
  }

  return mapChangedFile(record);
}

async function touchCollection(collectionId: string, updatedAt: Date) {
  await getDb().update(collections).set({ updatedAt }).where(eq(collections.id, collectionId));
}
