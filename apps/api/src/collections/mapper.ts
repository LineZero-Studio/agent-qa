import type { Collection, CollectionWithNotes, Note } from '@agent-qa/core';
import type { CollectionRecord, NoteRecord } from '../db/schema.js';

export function mapCollection(record: CollectionRecord): Collection {
  return {
    id: record.id,
    token: record.token,
    label: record.label,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function mapNote(record: NoteRecord): Note {
  const base = {
    id: record.id,
    collectionId: record.collectionId,
    status: record.status,
    body: record.body,
    pageUrl: record.pageUrl,
    ...(record.pageTitle ? { pageTitle: record.pageTitle } : {}),
    ...(record.contextJson ? { context: record.contextJson } : {}),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };

  if (record.kind === 'pinned') {
    if (!record.anchorJson) {
      throw new Error(`Pinned note ${record.id} is missing anchor data.`);
    }

    return {
      ...base,
      kind: 'pinned',
      anchor: record.anchorJson,
      ...(record.pinPlacementJson ? { pinPlacement: record.pinPlacementJson } : {}),
    };
  }

  return {
    ...base,
    kind: 'page',
  };
}

export function mapCollectionWithNotes(collection: CollectionRecord, notes: NoteRecord[]): CollectionWithNotes {
  return {
    ...mapCollection(collection),
    notes: notes.map(mapNote),
  };
}
