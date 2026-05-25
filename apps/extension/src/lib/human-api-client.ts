import {
  apiErrorResponseSchema,
  collectionResponseSchema,
  collectionTokenSchema,
  collectionWithNotesResponseSchema,
  createCollectionRequestSchema,
  createNoteRequestSchema,
  noteResponseSchema,
  updateCollectionRequestSchema,
  updateNoteRequestSchema,
  type Collection,
  type CollectionWithNotes,
  type CreateNoteRequest,
  type Note,
  type UpdateNoteRequest,
} from '@agent-qa/core';

const DEFAULT_API_BASE_URL = 'http://localhost:8787';
const TOKEN_PATTERN = /aq_[A-Za-z0-9_-]{24,}/;

export type HumanApiClientOptions = {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
};

export class HumanApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(input: { status: number; code: string; message: string; details?: unknown }) {
    super(input.message);
    this.name = 'HumanApiError';
    this.status = input.status;
    this.code = input.code;
    this.details = input.details;
  }
}

export class CollectionTokenParseError extends Error {
  constructor() {
    super('Enter a valid Agent QA token or collection link.');
    this.name = 'CollectionTokenParseError';
  }
}

export async function createHostedCollection(label: string, options: HumanApiClientOptions = {}): Promise<Collection> {
  const body = createCollectionRequestSchema.parse({ label });
  const json = await requestJson('/v1/collections', {
    method: 'POST',
    body,
    options,
  });

  return collectionResponseSchema.parse(json).collection;
}

export async function loadHostedCollection(
  tokenOrLink: string,
  options: HumanApiClientOptions = {},
): Promise<CollectionWithNotes> {
  const token = parseCollectionTokenInput(tokenOrLink);
  const json = await requestJson(`/v1/collections/${encodeURIComponent(token)}`, {
    method: 'GET',
    options,
  });

  return collectionWithNotesResponseSchema.parse(json).collection;
}

export async function updateHostedCollection(
  tokenOrLink: string,
  input: { label?: string | undefined },
  options: HumanApiClientOptions = {},
): Promise<Collection> {
  const token = parseCollectionTokenInput(tokenOrLink);
  const body = updateCollectionRequestSchema.parse(input);
  const json = await requestJson(`/v1/collections/${encodeURIComponent(token)}`, {
    method: 'PATCH',
    body,
    options,
  });

  return collectionResponseSchema.parse(json).collection;
}

export async function createHostedNote(
  tokenOrLink: string,
  input: CreateNoteRequest,
  options: HumanApiClientOptions = {},
): Promise<Note> {
  const token = parseCollectionTokenInput(tokenOrLink);
  const body = createNoteRequestSchema.parse(input);
  const json = await requestJson(`/v1/collections/${encodeURIComponent(token)}/notes`, {
    method: 'POST',
    body,
    options,
  });

  return noteResponseSchema.parse(json).note;
}

export async function updateHostedNote(
  tokenOrLink: string,
  noteId: string,
  input: UpdateNoteRequest,
  options: HumanApiClientOptions = {},
): Promise<Note> {
  const token = parseCollectionTokenInput(tokenOrLink);
  const body = updateNoteRequestSchema.parse(input);
  const json = await requestJson(`/v1/collections/${encodeURIComponent(token)}/notes/${encodeURIComponent(noteId)}`, {
    method: 'PATCH',
    body,
    options,
  });

  return noteResponseSchema.parse(json).note;
}

export async function deleteHostedNote(
  tokenOrLink: string,
  noteId: string,
  options: HumanApiClientOptions = {},
): Promise<void> {
  const token = parseCollectionTokenInput(tokenOrLink);
  await requestJson(`/v1/collections/${encodeURIComponent(token)}/notes/${encodeURIComponent(noteId)}`, {
    method: 'DELETE',
    options,
    expectJson: false,
  });
}

export function parseCollectionTokenInput(input: string): string {
  const trimmed = input.trim();
  const direct = collectionTokenSchema.safeParse(trimmed);
  if (direct.success) return direct.data;

  for (const candidate of getTokenCandidates(trimmed)) {
    const parsed = collectionTokenSchema.safeParse(candidate);
    if (parsed.success) return parsed.data;
  }

  throw new CollectionTokenParseError();
}

export function buildCollectionApiLink(tokenOrLink: string, baseUrl = getApiBaseUrl()) {
  const token = parseCollectionTokenInput(tokenOrLink);
  return buildUrl(`/v1/collections/${encodeURIComponent(token)}`, baseUrl).toString();
}

async function requestJson(
  path: string,
  input: {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    options: HumanApiClientOptions;
    expectJson?: boolean;
  },
) {
  const response = await getFetch(input.options)(buildUrl(path, input.options.baseUrl), {
    method: input.method,
    headers: input.body ? { 'content-type': 'application/json' } : undefined,
    body: input.body ? JSON.stringify(input.body) : undefined,
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  if (input.expectJson === false || response.status === 204) {
    return null;
  }

  return response.json();
}

async function createApiError(response: Response) {
  let body: unknown = null;

  try {
    body = await response.json();
  } catch {
    // Ignore non-JSON error bodies and fall back to status text below.
  }

  const parsed = apiErrorResponseSchema.safeParse(body);
  if (parsed.success) {
    return new HumanApiError({
      status: response.status,
      code: parsed.data.error.code,
      message: parsed.data.error.message,
      details: parsed.data.error.details,
    });
  }

  return new HumanApiError({
    status: response.status,
    code: 'api_error',
    message: response.statusText || 'API request failed',
  });
}

function getFetch(options: HumanApiClientOptions) {
  return options.fetchImpl ?? fetch;
}

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

function buildUrl(path: string, baseUrl = getApiBaseUrl()) {
  return new URL(path, withTrailingSlash(baseUrl));
}

function withTrailingSlash(value: string) {
  return value.endsWith('/') ? value : `${value}/`;
}

function getTokenCandidates(input: string) {
  const candidates = new Set<string>();
  const textMatch = TOKEN_PATTERN.exec(input);
  if (textMatch) candidates.add(textMatch[0]);

  try {
    const url = new URL(input);
    for (const key of ['token', 'collection', 'collectionToken']) {
      const value = url.searchParams.get(key);
      if (value) candidates.add(value);
    }

    for (const segment of url.pathname.split('/').filter(Boolean)) {
      candidates.add(decodeURIComponent(segment));
    }

    if (url.hash) {
      const hash = url.hash.slice(1);
      const hashMatch = TOKEN_PATTERN.exec(hash);
      if (hashMatch) candidates.add(hashMatch[0]);
      const hashParams = new URLSearchParams(hash);
      const hashToken = hashParams.get('token');
      if (hashToken) candidates.add(hashToken);
    }
  } catch {
    // Plain token inputs are handled above.
  }

  return candidates;
}
