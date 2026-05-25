import type { AnchorData, Note, NoteContext, PageNote, PinnedNote } from '@agent-qa/core';
import type { ModifierKey } from './modifier';

export type DraftCollection = {
  localId: string;
  state: 'draft' | 'hosted';
  token?: string;
  label: string;
  page: {
    url: string;
    title?: string;
  };
  notes: Note[];
  modifier: ModifierKey | null;
  updatedAt: string;
};

export function createLocalCollectionId() {
  return `local_${crypto.randomUUID()}`;
}

export function createLocalNoteId() {
  return `note_${crypto.randomUUID()}`;
}

export function createEmptyDraftCollection(input: {
  label: string;
  pageUrl: string;
  pageTitle?: string;
  modifier: ModifierKey | null;
}): DraftCollection {
  const now = new Date().toISOString();

  return {
    localId: createLocalCollectionId(),
    state: 'draft',
    label: input.label.trim(),
    page: {
      url: input.pageUrl,
      ...(input.pageTitle ? { title: input.pageTitle } : {}),
    },
    notes: [],
    modifier: input.modifier,
    updatedAt: now,
  };
}

export function createPinnedDraftNote(input: {
  collectionId: string;
  pageUrl: string;
  pageTitle?: string;
  anchor: AnchorData;
  body: string;
  context?: NoteContext;
}): PinnedNote {
  const now = new Date().toISOString();

  return {
    id: createLocalNoteId(),
    collectionId: input.collectionId,
    kind: 'pinned',
    status: 'open',
    body: input.body,
    pageUrl: input.pageUrl,
    ...(input.pageTitle ? { pageTitle: input.pageTitle } : {}),
    anchor: input.anchor,
    ...(input.context ? { context: input.context } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

export function createPageDraftNote(input: {
  collectionId: string;
  pageUrl: string;
  pageTitle?: string;
  body: string;
  context?: NoteContext;
}): PageNote {
  const now = new Date().toISOString();

  return {
    id: createLocalNoteId(),
    collectionId: input.collectionId,
    kind: 'page',
    status: 'open',
    body: input.body,
    pageUrl: input.pageUrl,
    ...(input.pageTitle ? { pageTitle: input.pageTitle } : {}),
    ...(input.context ? { context: input.context } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

export function isPinnedNote(note: Note): note is PinnedNote {
  return note.kind === 'pinned';
}

export function isPageNote(note: Note): note is PageNote {
  return note.kind === 'page';
}
