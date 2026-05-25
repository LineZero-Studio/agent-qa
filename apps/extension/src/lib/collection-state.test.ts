import { describe, expect, it } from 'vitest';
import type { AnchorData, PageNote } from '@agent-qa/core';
import {
  createEmptyDraftCollection,
  createPageDraftNote,
  createPinnedDraftNote,
  isPageNote,
  isPinnedNote,
} from './collection-state';

const anchor: AnchorData = {
  selector: 'button#save',
  domPath: [0, 1],
  tagName: 'BUTTON',
  id: 'save',
  textContent: 'Save',
  snapshot: {
    selector: 'button#save',
    tagName: 'BUTTON',
    id: 'save',
    textContent: 'Save',
  },
};
const context = {
  capturedAt: new Date().toISOString(),
  viewport: { width: 1280, height: 720 },
  devicePixelRatio: 1,
};

describe('collection state helpers', () => {
  it('creates draft collections with note-oriented state', () => {
    const collection = createEmptyDraftCollection({
      label: '  Homepage QA  ',
      pageUrl: 'https://example.com/home',
      pageTitle: 'Home',
      modifier: 'Alt',
    });

    expect(collection.localId).toMatch(/^local_/);
    expect(collection.state).toBe('draft');
    expect(collection.label).toBe('Homepage QA');
    expect(collection.page).toEqual({ url: 'https://example.com/home', title: 'Home' });
    expect(collection.notes).toEqual([]);
    expect(collection.modifier).toBe('Alt');
    expect(collection).not.toHaveProperty('comments');
    expect(collection).not.toHaveProperty('metadata');
  });

  it('creates pinned notes with collection/page context', () => {
    const note = createPinnedDraftNote({
      collectionId: 'local_collection',
      pageUrl: 'https://example.com/home',
      pageTitle: 'Home',
      anchor,
      body: 'Align this button with the headline.',
      context,
    });

    expect(note.id).toMatch(/^note_/);
    expect(note.collectionId).toBe('local_collection');
    expect(note.kind).toBe('pinned');
    expect(note.status).toBe('open');
    expect(note.body).toBe('Align this button with the headline.');
    expect(note.pageUrl).toBe('https://example.com/home');
    expect(note.pageTitle).toBe('Home');
    expect(note.anchor).toEqual(anchor);
    expect(note.context).toEqual(context);
    expect(isPinnedNote(note)).toBe(true);
  });

  it('distinguishes page notes from pinned notes', () => {
    const pageNote = createPageDraftNote({
      collectionId: 'local_collection',
      pageUrl: 'https://example.com/home',
      body: 'General page note.',
      context,
    });
    const manualPageNote: PageNote = {
      id: 'note_page',
      collectionId: 'local_collection',
      kind: 'page',
      status: 'open',
      body: 'General page note.',
      pageUrl: 'https://example.com/home',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(isPinnedNote(pageNote)).toBe(false);
    expect(isPageNote(pageNote)).toBe(true);
    expect(pageNote.context).toEqual(context);
    expect(isPageNote(manualPageNote)).toBe(true);
  });
});
