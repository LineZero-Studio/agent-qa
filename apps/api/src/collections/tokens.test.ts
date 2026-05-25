import { describe, expect, it } from 'vitest';
import { collectionTokenSchema } from '@agent-qa/core';
import { createCollectionToken } from './tokens.js';

describe('collection tokens', () => {
  it('creates valid collection tokens', () => {
    expect(collectionTokenSchema.safeParse(createCollectionToken()).success).toBe(true);
  });

  it('creates high-entropy unique tokens', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => createCollectionToken()));

    expect(tokens.size).toBe(100);
  });
});
