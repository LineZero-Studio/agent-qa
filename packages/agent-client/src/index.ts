import { access, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import {
  agentNotesForUrlResponseSchema,
  agentNotesResponseSchema,
  agentStatusRequestSchema,
  agentUpdateResponseSchema,
  apiErrorResponseSchema,
  appendImplementationNoteRequestSchema,
  assertAgentCanSetStatus,
  changedFileResponseSchema,
  collectionTokenSchema,
  idSchema,
  linkChangedFileRequestSchema,
  noteResponseSchema,
  type AgentAllowedStatus,
  type AgentUpdate,
  type ChangedFileLink,
  type LinkChangedFileRequest,
  type Note,
  type NoteUrlMatch,
} from '@agent-qa/core';

export const AGENT_QA_CONFIG_DIR = '.agent-qa';
export const AGENT_QA_CONFIG_FILE = 'config.json';
export const AGENT_QA_API_URL_ENV = 'AGENT_QA_API_URL';
export const AGENT_QA_COLLECTION_TOKEN_ENV = 'AGENT_QA_COLLECTION_TOKEN';

export type AgentQaConfigFile = {
  apiUrl?: string;
  collectionToken?: string;
};

export type ResolvedAgentQaConfig = {
  apiUrl: string;
  collectionToken: string;
  configPath: string | null;
};

export type ResolveAgentQaConfigOptions = {
  cwd?: string;
  configPath?: string;
  env?: Record<string, string | undefined>;
};

export class AgentQaConfigError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AgentQaConfigError';
    this.code = code;
  }
}

export type AgentQaClientOptions = {
  apiUrl: string;
  collectionToken: string;
  fetchImpl?: typeof fetch;
};

export type AgentQaClient = {
  listNotes: () => Promise<Note[]>;
  listOpenNotes: () => Promise<Note[]>;
  getNote: (noteId: string) => Promise<Note>;
  getNotesForUrl: (url: string) => Promise<NoteUrlMatch[]>;
  setAgentStatus: (noteId: string, status: AgentAllowedStatus, body?: string) => Promise<AgentUpdate>;
  markAttempted: (noteId: string, body?: string) => Promise<AgentUpdate>;
  markNeedsReview: (noteId: string, body?: string) => Promise<AgentUpdate>;
  markStale: (noteId: string, body?: string) => Promise<AgentUpdate>;
  appendImplementationNote: (noteId: string, body: string) => Promise<AgentUpdate>;
  linkChangedFile: (noteId: string, input: LinkChangedFileRequest) => Promise<ChangedFileLink>;
  linkChangedFiles: (noteId: string, inputs: LinkChangedFileRequest[]) => Promise<ChangedFileLink[]>;
};

export type CreateAgentQaClientFromConfigOptions = ResolveAgentQaConfigOptions & {
  fetchImpl?: typeof fetch;
};

export class AgentQaApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(input: { status: number; code: string; message: string; details?: unknown }) {
    super(input.message);
    this.name = 'AgentQaApiError';
    this.status = input.status;
    this.code = input.code;
    this.details = input.details;
  }
}

export async function createAgentQaClientFromConfig(
  options: CreateAgentQaClientFromConfigOptions = {},
): Promise<AgentQaClient> {
  const config = await resolveAgentQaConfig(options);
  return createAgentQaClient({
    apiUrl: config.apiUrl,
    collectionToken: config.collectionToken,
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  });
}

export function createAgentQaClient(options: AgentQaClientOptions): AgentQaClient {
  const apiUrl = normalizeApiUrl(options.apiUrl);
  const collectionToken = parseCollectionToken(options.collectionToken);
  const fetchImpl = options.fetchImpl ?? fetch;

  async function listNotes() {
    const json = await requestJson(fetchImpl, apiUrl, `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes`, {
      method: 'GET',
    });

    return agentNotesResponseSchema.parse(json).notes;
  }

  async function setAgentStatus(noteId: string, status: AgentAllowedStatus, body?: string) {
    assertAgentCanSetStatus(status);
    const validNoteId = parseNoteId(noteId);
    const payload = agentStatusRequestSchema.parse({
      status,
      ...(body ? { body } : {}),
    });
    const json = await requestJson(
      fetchImpl,
      apiUrl,
      `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes/${encodeURIComponent(validNoteId)}/status`,
      {
        method: 'POST',
        body: payload,
      },
    );

    return agentUpdateResponseSchema.parse(json).update;
  }

  async function linkChangedFile(noteId: string, input: LinkChangedFileRequest) {
    const validNoteId = parseNoteId(noteId);
    const payload = linkChangedFileRequestSchema.parse(input);
    const json = await requestJson(
      fetchImpl,
      apiUrl,
      `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes/${encodeURIComponent(validNoteId)}/changed-files`,
      {
        method: 'POST',
        body: payload,
      },
    );

    return changedFileResponseSchema.parse(json).changedFile;
  }

  return {
    listNotes,
    async listOpenNotes() {
      return (await listNotes()).filter((note) => note.status === 'open');
    },
    async getNote(noteId: string) {
      const validNoteId = parseNoteId(noteId);
      const json = await requestJson(
        fetchImpl,
        apiUrl,
        `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes/${encodeURIComponent(validNoteId)}`,
        { method: 'GET' },
      );

      return noteResponseSchema.parse(json).note;
    },
    async getNotesForUrl(url: string) {
      const requestedUrl = new URL(url).toString();
      const json = await requestJson(
        fetchImpl,
        apiUrl,
        `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes/by-url?url=${encodeURIComponent(requestedUrl)}`,
        { method: 'GET' },
      );

      return agentNotesForUrlResponseSchema.parse(json).matches;
    },
    setAgentStatus,
    markAttempted(noteId: string, body?: string) {
      return setAgentStatus(noteId, 'attempted', body);
    },
    markNeedsReview(noteId: string, body?: string) {
      return setAgentStatus(noteId, 'needs_review', body);
    },
    markStale(noteId: string, body?: string) {
      return setAgentStatus(noteId, 'stale', body);
    },
    async appendImplementationNote(noteId: string, body: string) {
      const validNoteId = parseNoteId(noteId);
      const payload = appendImplementationNoteRequestSchema.parse({ body });
      const json = await requestJson(
        fetchImpl,
        apiUrl,
        `/v1/agent/collections/${encodeURIComponent(collectionToken)}/notes/${encodeURIComponent(validNoteId)}/implementation-notes`,
        {
          method: 'POST',
          body: payload,
        },
      );

      return agentUpdateResponseSchema.parse(json).update;
    },
    linkChangedFile,
    async linkChangedFiles(noteId: string, inputs: LinkChangedFileRequest[]) {
      const linkedFiles: ChangedFileLink[] = [];
      for (const input of inputs) {
        linkedFiles.push(await linkChangedFile(noteId, input));
      }

      return linkedFiles;
    },
  };
}

export async function resolveAgentQaConfig(
  options: ResolveAgentQaConfigOptions = {},
): Promise<ResolvedAgentQaConfig> {
  const env = options.env ?? process.env;
  const configPath = options.configPath ? resolve(options.configPath) : await findAgentQaConfig(options.cwd);
  const fileConfig = configPath ? await readAgentQaConfigFile(configPath) : {};
  const rawApiUrl = env[AGENT_QA_API_URL_ENV] ?? fileConfig.apiUrl;
  const rawCollectionToken = env[AGENT_QA_COLLECTION_TOKEN_ENV] ?? fileConfig.collectionToken;

  if (!rawApiUrl || !rawCollectionToken) {
    throw new AgentQaConfigError('missing_config', createMissingConfigMessage(Boolean(configPath), rawApiUrl, rawCollectionToken));
  }

  return {
    apiUrl: normalizeApiUrl(rawApiUrl),
    collectionToken: parseCollectionToken(rawCollectionToken),
    configPath,
  };
}

export async function findAgentQaConfig(cwd = process.cwd()): Promise<string | null> {
  let current = resolve(cwd);

  while (true) {
    const candidate = join(current, AGENT_QA_CONFIG_DIR, AGENT_QA_CONFIG_FILE);
    if (await pathExists(candidate)) return candidate;

    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

async function requestJson(
  fetchImpl: typeof fetch,
  apiUrl: string,
  path: string,
  input: {
    method: 'GET' | 'POST';
    body?: unknown;
  },
) {
  const init: RequestInit = {
    method: input.method,
    ...(input.body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(input.body) } : {}),
  };
  const response = await fetchImpl(new URL(path, withTrailingSlash(apiUrl)), init);

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json();
}

async function createApiError(response: Response) {
  let body: unknown = null;

  try {
    body = await response.json();
  } catch {
    // Fall back to status text below when the API does not return JSON.
  }

  const parsed = apiErrorResponseSchema.safeParse(body);
  if (parsed.success) {
    return new AgentQaApiError({
      status: response.status,
      code: parsed.data.error.code,
      message: parsed.data.error.message,
      details: parsed.data.error.details,
    });
  }

  return new AgentQaApiError({
    status: response.status,
    code: 'api_error',
    message: response.statusText || 'Agent QA API request failed',
  });
}

function parseNoteId(value: string) {
  const noteId = idSchema.safeParse(value);
  if (!noteId.success) {
    throw new AgentQaConfigError('invalid_note_id', 'Agent QA note ID must be a non-empty string.');
  }

  return noteId.data;
}

async function readAgentQaConfigFile(configPath: string): Promise<AgentQaConfigFile> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(await readFile(configPath, 'utf8'));
  } catch (error) {
    const message = error instanceof SyntaxError ? 'Config file is not valid JSON' : 'Config file could not be read';
    throw new AgentQaConfigError('invalid_config_file', `${message}: ${configPath}`);
  }

  if (!isObject(parsed)) {
    throw new AgentQaConfigError('invalid_config_file', `Config file must contain a JSON object: ${configPath}`);
  }

  const apiUrl = getOptionalString(parsed, 'apiUrl', configPath);
  const collectionToken = getOptionalString(parsed, 'collectionToken', configPath);

  return {
    ...(apiUrl ? { apiUrl } : {}),
    ...(collectionToken ? { collectionToken } : {}),
  };
}

function normalizeApiUrl(value: string) {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new AgentQaConfigError('invalid_api_url', 'Agent QA API URL must be a valid URL.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new AgentQaConfigError('invalid_api_url', 'Agent QA API URL must use http or https.');
  }

  return url.toString().replace(/\/$/, '');
}

function withTrailingSlash(value: string) {
  return value.endsWith('/') ? value : `${value}/`;
}

function parseCollectionToken(value: string) {
  const token = collectionTokenSchema.safeParse(value);
  if (!token.success) {
    throw new AgentQaConfigError('invalid_collection_token', 'Agent QA collection token must start with aq_ and include a secure token.');
  }

  return token.data;
}

function getOptionalString(value: Record<string, unknown>, key: keyof AgentQaConfigFile, configPath: string) {
  const field = value[key];
  if (field === undefined) return undefined;
  if (typeof field !== 'string') {
    throw new AgentQaConfigError('invalid_config_file', `Config field "${key}" must be a string: ${configPath}`);
  }

  return field;
}

function createMissingConfigMessage(hasConfigFile: boolean, apiUrl: string | undefined, collectionToken: string | undefined) {
  const missing = [
    apiUrl ? null : 'apiUrl',
    collectionToken ? null : 'collectionToken',
  ].filter(Boolean);
  const setup = `Run \`agent-qa init --collection <token> --api-url <url>\` or set ${AGENT_QA_API_URL_ENV} and ${AGENT_QA_COLLECTION_TOKEN_ENV}.`;

  if (!hasConfigFile) {
    return `Agent QA config not found. ${setup}`;
  }

  return `Agent QA config is missing ${missing.join(' and ')}. ${setup}`;
}

async function pathExists(path: string) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
