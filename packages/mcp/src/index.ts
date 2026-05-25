import {
  createAgentQaClientFromConfig,
  type AgentQaClient,
  type CreateAgentQaClientFromConfigOptions,
} from '@agent-qa/agent-client';
import { linkChangedFileRequestSchema, type LinkChangedFileRequest } from '@agent-qa/core';

export type AgentQaMcpContext = CreateAgentQaClientFromConfigOptions & {
  client?: AgentQaClient;
};

export type AgentQaMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (input: unknown) => Promise<unknown>;
};

export class McpToolInputError extends Error {
  readonly code = 'invalid_tool_input';

  constructor(message: string) {
    super(message);
    this.name = 'McpToolInputError';
  }
}

export function createAgentQaMcpTools(context: AgentQaMcpContext = {}): AgentQaMcpTool[] {
  const getClient = async () => context.client ?? createAgentQaClientFromConfig(context);

  return [
    {
      name: 'get_notes_for_url',
      description: 'Get Agent QA notes matching a page URL, including exact/fallback match metadata.',
      inputSchema: objectSchema({
        url: { type: 'string', format: 'uri' },
      }),
      async handler(input) {
        const { url } = requireStringFields(input, ['url']);
        return (await getClient()).getNotesForUrl(url);
      },
    },
    {
      name: 'list_open_notes',
      description: 'List open Agent QA notes in the configured collection.',
      inputSchema: objectSchema({}),
      async handler(input) {
        requireObject(input);
        return (await getClient()).listOpenNotes();
      },
    },
    {
      name: 'get_note',
      description: 'Read one Agent QA note by ID.',
      inputSchema: objectSchema({
        noteId: { type: 'string' },
      }),
      async handler(input) {
        const { noteId } = requireStringFields(input, ['noteId']);
        return (await getClient()).getNote(noteId);
      },
    },
    {
      name: 'mark_attempted',
      description: 'Mark a note attempted and optionally append an implementation note.',
      inputSchema: objectSchema({
        noteId: { type: 'string' },
        body: { type: 'string' },
      }, ['body']),
      async handler(input) {
        const { noteId } = requireStringFields(input, ['noteId']);
        const body = getOptionalString(input, 'body');
        return (await getClient()).markAttempted(noteId, body);
      },
    },
    {
      name: 'mark_needs_review',
      description: 'Mark a note as needing human review and optionally append an implementation note.',
      inputSchema: objectSchema({
        noteId: { type: 'string' },
        body: { type: 'string' },
      }, ['body']),
      async handler(input) {
        const { noteId } = requireStringFields(input, ['noteId']);
        const body = getOptionalString(input, 'body');
        return (await getClient()).markNeedsReview(noteId, body);
      },
    },
    {
      name: 'append_implementation_note',
      description: 'Append an implementation note without changing human note text.',
      inputSchema: objectSchema({
        noteId: { type: 'string' },
        body: { type: 'string' },
      }),
      async handler(input) {
        const { noteId, body } = requireStringFields(input, ['noteId', 'body']);
        return (await getClient()).appendImplementationNote(noteId, body);
      },
    },
    {
      name: 'link_changed_files',
      description: 'Link one or more changed files to a note.',
      inputSchema: objectSchema({
        noteId: { type: 'string' },
        files: {
          type: 'array',
          items: objectSchema({
            path: { type: 'string' },
            line: { type: 'number' },
            summary: { type: 'string' },
          }, ['line', 'summary']),
        },
      }),
      async handler(input) {
        const { noteId } = requireStringFields(input, ['noteId']);
        const files = requireChangedFiles(input);
        return (await getClient()).linkChangedFiles(noteId, files);
      },
    },
  ];
}

export async function callAgentQaMcpTool(name: string, input: unknown, context: AgentQaMcpContext = {}) {
  const tool = createAgentQaMcpTools(context).find((candidate) => candidate.name === name);
  if (!tool) throw new McpToolInputError(`Unknown Agent QA MCP tool "${name}".`);

  return tool.handler(input);
}

function objectSchema(properties: Record<string, unknown>, optional: string[] = []) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties).filter((key) => !optional.includes(key)),
    additionalProperties: false,
  };
}

function requireStringFields<const T extends readonly string[]>(
  input: unknown,
  fields: T,
): { [K in T[number]]: string } {
  const object = requireObject(input);
  const values: Partial<Record<T[number], string>> = {};

  for (const field of fields as readonly T[number][]) {
    const value = object[field];
    if (typeof value !== 'string' || !value.trim()) {
      throw new McpToolInputError(`Missing required string field "${field}".`);
    }

    values[field] = value;
  }

  return values as { [K in T[number]]: string };
}

function requireChangedFiles(input: unknown) {
  const object = requireObject(input);
  const files = object.files;
  if (!Array.isArray(files) || files.length === 0) {
    throw new McpToolInputError('Missing required changed files.');
  }

  return files.map((file) => {
    const parsed = linkChangedFileRequestSchema.safeParse(file);
    if (!parsed.success) {
      throw new McpToolInputError('Changed files must include a valid path and optional line/summary.');
    }

    return parsed.data;
  }) satisfies LinkChangedFileRequest[];
}

function getOptionalString(input: unknown, field: string) {
  const object = requireObject(input);
  const value = object[field];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new McpToolInputError(`Field "${field}" must be a string.`);

  return value;
}

function requireObject(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new McpToolInputError('Tool input must be an object.');
  }

  return input as Record<string, unknown>;
}
