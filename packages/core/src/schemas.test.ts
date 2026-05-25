import { describe, expect, it } from 'vitest';
import {
  NOTE_BODY_MAX_LENGTH,
  agentStatusRequestSchema,
  collectionSchema,
  collectionTokenSchema,
  createNoteRequestSchema,
  noteSchema,
} from './index.js';

const now = new Date().toISOString();

const baseAnchor = {
  selector: 'button#submit',
  domPath: [0, 1, 2],
  tagName: 'BUTTON',
  id: 'submit',
  textContent: 'Submit',
  snapshot: {
    selector: 'button#submit',
    tagName: 'BUTTON',
    id: 'submit',
    textContent: 'Submit',
  },
};

describe('core schemas', () => {
  it('validates collection tokens and collections', () => {
    expect(collectionTokenSchema.safeParse('aq_abcdefghijklmnopqrstuvwxyz').success).toBe(true);
    expect(collectionTokenSchema.safeParse('qa_abcdefghijklmnopqrstuvwxyz').success).toBe(false);

    expect(
      collectionSchema.safeParse({
        id: 'collection_1',
        token: 'aq_abcdefghijklmnopqrstuvwxyz',
        label: 'Homepage QA',
        createdAt: now,
        updatedAt: now,
      }).success,
    ).toBe(true);
  });

  it('validates pinned notes with anchors', () => {
    const result = noteSchema.safeParse({
      id: 'note_1',
      collectionId: 'collection_1',
      kind: 'pinned',
      status: 'open',
      body: 'Button copy should be clearer.',
      pageUrl: 'https://example.com/home',
      pageTitle: 'Home',
      anchor: baseAnchor,
      createdAt: now,
      updatedAt: now,
    });

    expect(result.success).toBe(true);
  });

  it('validates page notes without anchors', () => {
    const result = noteSchema.safeParse({
      id: 'note_1',
      collectionId: 'collection_1',
      kind: 'page',
      status: 'open',
      body: 'The page feels visually unbalanced.',
      pageUrl: 'https://example.com/home',
      createdAt: now,
      updatedAt: now,
    });

    expect(result.success).toBe(true);
  });

  it('rejects page notes with anchors', () => {
    const result = noteSchema.safeParse({
      id: 'note_1',
      collectionId: 'collection_1',
      kind: 'page',
      status: 'open',
      body: 'This should not be anchored.',
      pageUrl: 'https://example.com/home',
      anchor: baseAnchor,
      createdAt: now,
      updatedAt: now,
    });

    expect(result.success).toBe(false);
  });

  it('rejects long note bodies', () => {
    const result = createNoteRequestSchema.safeParse({
      kind: 'page',
      body: 'x'.repeat(NOTE_BODY_MAX_LENGTH + 1),
      page: { url: 'https://example.com/home' },
    });

    expect(result.success).toBe(false);
  });

  it('rejects human-only statuses in agent status requests', () => {
    expect(agentStatusRequestSchema.safeParse({ status: 'attempted' }).success).toBe(true);
    expect(agentStatusRequestSchema.safeParse({ status: 'verified' }).success).toBe(false);
    expect(agentStatusRequestSchema.safeParse({ status: 'wont_fix' }).success).toBe(false);
  });
});
