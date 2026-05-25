export type UrlMatchResult =
  | { match: 'exact'; requestedUrl: string; noteUrl: string }
  | { match: 'fallback'; requestedUrl: string; noteUrl: string }
  | { match: 'none'; requestedUrl: string; noteUrl: string; reason: string };

export function getPathQueryKey(value: string) {
  const url = new URL(value);
  return `${url.pathname}${url.search}`;
}

export function compareNoteUrl(input: { requestedUrl: string; noteUrl: string }): UrlMatchResult {
  const requested = parseUrl(input.requestedUrl);
  const note = parseUrl(input.noteUrl);

  if (!requested.ok) {
    return {
      match: 'none',
      requestedUrl: input.requestedUrl,
      noteUrl: input.noteUrl,
      reason: `Invalid requested URL: ${requested.reason}`,
    };
  }

  if (!note.ok) {
    return {
      match: 'none',
      requestedUrl: input.requestedUrl,
      noteUrl: input.noteUrl,
      reason: `Invalid note URL: ${note.reason}`,
    };
  }

  if (requested.url.href === note.url.href) {
    return { match: 'exact', requestedUrl: requested.url.href, noteUrl: note.url.href };
  }

  if (getPathQueryKey(requested.url.href) === getPathQueryKey(note.url.href)) {
    return { match: 'fallback', requestedUrl: requested.url.href, noteUrl: note.url.href };
  }

  return {
    match: 'none',
    requestedUrl: requested.url.href,
    noteUrl: note.url.href,
    reason: 'URL path/query did not match',
  };
}

export function filterUrlMatches<T extends { pageUrl: string }>(requestedUrl: string, notes: T[]) {
  const exact: Array<{ note: T; match: 'exact' }> = [];
  const fallback: Array<{ note: T; match: 'fallback' }> = [];

  for (const note of notes) {
    const result = compareNoteUrl({ requestedUrl, noteUrl: note.pageUrl });

    if (result.match === 'exact') {
      exact.push({ note, match: result.match });
    }

    if (result.match === 'fallback') {
      fallback.push({ note, match: result.match });
    }
  }

  return exact.length ? exact : fallback;
}

function parseUrl(value: string): { ok: true; url: URL } | { ok: false; reason: string } {
  try {
    return { ok: true, url: new URL(value) };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : 'unknown parse error' };
  }
}
