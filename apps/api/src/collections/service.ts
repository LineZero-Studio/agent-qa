import { eq } from 'drizzle-orm';
import type { Collection, CollectionWithNotes } from '@agent-qa/core';
import { getDb } from '../db/client.js';
import { collections, notes } from '../db/schema.js';
import { HttpError } from '../http/errors.js';
import { mapCollection, mapCollectionWithNotes } from './mapper.js';
import { createCollectionToken } from './tokens.js';

export async function createCollection(input: { label: string }): Promise<Collection> {
  const [record] = await getDb()
    .insert(collections)
    .values({
      token: createCollectionToken(),
      label: input.label,
    })
    .returning();

  if (!record) {
    throw new HttpError(500, 'collection_create_failed', 'Failed to create collection');
  }

  return mapCollection(record);
}

export async function loadCollection(token: string): Promise<CollectionWithNotes> {
  const [collection] = await getDb().select().from(collections).where(eq(collections.token, token)).limit(1);

  if (!collection) {
    throw new HttpError(404, 'collection_not_found', 'Collection not found');
  }

  const collectionNotes = await getDb().select().from(notes).where(eq(notes.collectionId, collection.id));

  return mapCollectionWithNotes(collection, collectionNotes);
}

export async function updateCollection(token: string, input: { label?: string | undefined }): Promise<Collection> {
  const [record] = await getDb()
    .update(collections)
    .set({
      ...(input.label ? { label: input.label } : {}),
      updatedAt: new Date(),
    })
    .where(eq(collections.token, token))
    .returning();

  if (!record) {
    throw new HttpError(404, 'collection_not_found', 'Collection not found');
  }

  return mapCollection(record);
}
