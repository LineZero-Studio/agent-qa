import { describe, expect, it } from 'vitest';
import { compareNoteUrl, filterUrlMatches, getPathQueryKey } from './url-matching.js';

describe('url matching', () => {
  it('builds path/query keys without hostnames', () => {
    expect(getPathQueryKey('https://staging.example.com/pricing?plan=pro#section')).toBe('/pricing?plan=pro');
  });

  it('prefers exact URL matches', () => {
    expect(
      compareNoteUrl({
        requestedUrl: 'https://example.com/pricing?plan=pro',
        noteUrl: 'https://example.com/pricing?plan=pro',
      }).match,
    ).toBe('exact');
  });

  it('falls back to same path and query across hosts', () => {
    expect(
      compareNoteUrl({
        requestedUrl: 'http://localhost:3000/pricing?plan=pro',
        noteUrl: 'https://staging.example.com/pricing?plan=pro',
      }).match,
    ).toBe('fallback');
  });

  it('does not fallback across different query strings', () => {
    expect(
      compareNoteUrl({
        requestedUrl: 'http://localhost:3000/pricing?plan=basic',
        noteUrl: 'https://staging.example.com/pricing?plan=pro',
      }).match,
    ).toBe('none');
  });

  it('returns exact matches before fallback matches', () => {
    const matches = filterUrlMatches('https://example.com/pricing', [
      { id: 'fallback', pageUrl: 'http://localhost:3000/pricing' },
      { id: 'exact', pageUrl: 'https://example.com/pricing' },
    ]);

    expect(matches).toEqual([{ note: { id: 'exact', pageUrl: 'https://example.com/pricing' }, match: 'exact' }]);
  });

  it('returns fallback matches when exact matches are absent', () => {
    const matches = filterUrlMatches('https://example.com/pricing', [
      { id: 'fallback', pageUrl: 'http://localhost:3000/pricing' },
      { id: 'miss', pageUrl: 'https://example.com/about' },
    ]);

    expect(matches).toEqual([{ note: { id: 'fallback', pageUrl: 'http://localhost:3000/pricing' }, match: 'fallback' }]);
  });
});
