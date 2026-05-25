import { and, eq } from 'drizzle-orm';
import type { CreateNoteRequest, Note, UpdateNoteRequest } from '@agent-qa/core';
import { getDb } from '../db/client.js';
import { collections, notes } from '../db/schema.js';
import { HttpError } from '../http/errors.js';
import { mapNote } from '../collections/mapper.js';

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

export async function createNote(token: string, input: CreateNoteRequest): Promise<Note> {
  const collectionId = await findCollectionId(token);
  const now = new Date();

  const [record] = await getDb()
    .insert(notes)
    .values({
      collectionId,
      kind: input.kind,
      status: 'open',
      body: input.body,
      pageUrl: input.page.url,
      pageTitle: input.page.title,
      anchorJson: input.kind === 'pinned' ? input.anchor : undefined,
      pinPlacementJson: input.kind === 'pinned' ? input.pinPlacement : undefined,
      contextJson: input.context,
    })
    .returning();

  await touchCollection(collectionId, now);

  if (!record) {
    throw new HttpError(500, 'note_create_failed', 'Failed to create note');
  }

  return mapNote(record);
}

export async function updateNote(token: string, noteId: string, input: UpdateNoteRequest): Promise<Note> {
  const collectionId = await findCollectionId(token);
  const now = new Date();

  const [record] = await getDb()
    .update(notes)
    .set({
      ...(input.body ? { body: input.body } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.anchor ? { anchorJson: input.anchor, kind: 'pinned' as const } : {}),
      ...(input.pinPlacement === null ? { pinPlacementJson: null } : {}),
      ...(input.pinPlacement ? { pinPlacementJson: input.pinPlacement } : {}),
      ...(input.context ? { contextJson: input.context } : {}),
      updatedAt: now,
    })
    .where(and(eq(notes.id, noteId), eq(notes.collectionId, collectionId)))
    .returning();

  if (!record) {
    throw new HttpError(404, 'note_not_found', 'Note not found');
  }

  await touchCollection(collectionId, now);

  return mapNote(record);
}

export async function deleteNote(token: string, noteId: string): Promise<void> {
  const collectionId = await findCollectionId(token);
  const deleted = await getDb()
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.collectionId, collectionId)))
    .returning({ id: notes.id });

  if (deleted.length === 0) {
    throw new HttpError(404, 'note_not_found', 'Note not found');
  }

  await touchCollection(collectionId, new Date());
}

async function touchCollection(collectionId: string, updatedAt: Date) {
  await getDb().update(collections).set({ updatedAt }).where(eq(collections.id, collectionId));
}
