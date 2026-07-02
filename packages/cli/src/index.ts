#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectionTokenSchema } from '@agent-qa/core';
import {
  AGENT_QA_CONFIG_DIR,
  AGENT_QA_CONFIG_FILE,
  AgentQaApiError,
  AgentQaConfigError,
  createAgentQaClient,
  createAgentQaClientFromConfig,
} from '@agent-qa/agent-client';

type CliIo = {
  stdout?: (message: string) => void;
  stderr?: (message: string) => void;
};

export type CliOptions = CliIo & {
  cwd?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
};

type ParsedArgs = {
  command?: string;
  positionals: string[];
  options: Record<string, string>;
};

export async function runCli(argv: string[] = process.argv.slice(2), options: CliOptions = {}) {
  const io = {
    stdout: options.stdout ?? console.log,
    stderr: options.stderr ?? console.error,
  };

  try {
    const args = parseArgs(argv);

    switch (args.command) {
      case 'init':
        await initCommand(args, getCommandCwd(options), io);
        return 0;
      case 'list': {
        const client = await createClient(options);
        printJson(io, await client.listOpenNotes());
        return 0;
      }
      case 'read': {
        const client = await createClient(options);
        printJson(io, await client.getNote(requiredArg(args, 0, 'note id')));
        return 0;
      }
      case 'for-url': {
        const client = await createClient(options);
        printJson(io, await client.getNotesForUrl(requiredArg(args, 0, 'url')));
        return 0;
      }
      case 'attempted': {
        const client = await createClient(options);
        printJson(
          io,
          await client.markAttempted(requiredArg(args, 0, 'note id'), args.options.body),
        );
        return 0;
      }
      case 'needs-review': {
        const client = await createClient(options);
        printJson(
          io,
          await client.markNeedsReview(requiredArg(args, 0, 'note id'), args.options.body),
        );
        return 0;
      }
      case 'implementation-note': {
        const client = await createClient(options);
        printJson(
          io,
          await client.appendImplementationNote(requiredArg(args, 0, 'note id'), requiredOption(args, 'body')),
        );
        return 0;
      }
      case 'changed-file': {
        const client = await createClient(options);
        printJson(
          io,
          await client.linkChangedFile(requiredArg(args, 0, 'note id'), {
            path: requiredOption(args, 'path'),
            ...(args.options.line ? { line: parsePositiveInt(args.options.line, 'line') } : {}),
            ...(args.options.summary ? { summary: args.options.summary } : {}),
          }),
        );
        return 0;
      }
      case 'help':
      case undefined:
        io.stdout(helpText());
        return 0;
      default:
        throw new Error(`Unknown command "${args.command}".\n\n${helpText()}`);
    }
  } catch (error) {
    io.stderr(formatError(error));
    return 1;
  }
}

async function initCommand(args: ParsedArgs, cwd: string, io: Required<CliIo>) {
  const apiUrl = requiredOption(args, 'api-url');
  const collectionToken = requiredOption(args, 'collection');
  validateInitInput(apiUrl, collectionToken);

  const configDir = join(resolve(cwd), AGENT_QA_CONFIG_DIR);
  const configPath = join(configDir, AGENT_QA_CONFIG_FILE);
  await mkdir(configDir, { recursive: true });
  await writeFile(
    configPath,
    `${JSON.stringify(
      {
        apiUrl,
        collectionToken,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  io.stdout(`Wrote ${configPath}`);
}

function createClient(options: CliOptions) {
  return createAgentQaClientFromConfig({
    cwd: getCommandCwd(options),
    ...(options.env ? { env: options.env } : {}),
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  });
}

function getCommandCwd(options: CliOptions) {
  return options.cwd ?? options.env?.INIT_CWD ?? process.env.INIT_CWD ?? process.cwd();
}

function validateInitInput(apiUrl: string, collectionToken: string) {
  try {
    new URL(apiUrl);
  } catch {
    throw new Error('--api-url must be a valid URL.');
  }

  const parsed = collectionTokenSchema.safeParse(collectionToken);
  if (!parsed.success) {
    throw new Error('--collection must be a valid Agent QA collection token.');
  }

  createAgentQaClient({
    apiUrl,
    collectionToken,
    fetchImpl: fetch,
  });
}

function parseArgs(argv: string[]): ParsedArgs {
  const [command, ...rest] = argv;
  const positionals: string[] = [];
  const parsedOptions: Record<string, string> = {};

  for (let index = 0; index < rest.length; index += 1) {
    const value = rest[index];
    if (!value?.startsWith('--')) {
      if (value) positionals.push(value);
      continue;
    }

    const key = value.slice(2);
    const optionValue = rest[index + 1];
    if (!optionValue || optionValue.startsWith('--')) {
      throw new Error(`Missing value for --${key}.`);
    }

    parsedOptions[key] = optionValue;
    index += 1;
  }

  return {
    ...(command ? { command } : {}),
    positionals,
    options: parsedOptions,
  };
}

function requiredArg(args: ParsedArgs, index: number, label: string) {
  const value = args.positionals[index];
  if (!value) throw new Error(`Missing ${label}.`);
  return value;
}

function requiredOption(args: ParsedArgs, key: string) {
  const value = args.options[key];
  if (!value) throw new Error(`Missing --${key}.`);
  return value;
}

function parsePositiveInt(value: string, label: string) {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number) || number <= 0) {
    throw new Error(`--${label} must be a positive integer.`);
  }

  return number;
}

function printJson(io: Required<CliIo>, value: unknown) {
  io.stdout(JSON.stringify(value, null, 2));
}

function formatError(error: unknown) {
  if (error instanceof AgentQaConfigError || error instanceof AgentQaApiError || error instanceof Error) {
    return error.message;
  }

  return 'Agent QA command failed.';
}

function helpText() {
  return [
    'Usage: agent-qa <command>',
    '',
    'Commands:',
    '  init --collection <token> --api-url <url>',
    '  list',
    '  read <note-id>',
    '  for-url <url>',
    '  attempted <note-id> [--body <text>]',
    '  needs-review <note-id> [--body <text>]',
    '  implementation-note <note-id> --body <text>',
    '  changed-file <note-id> --path <path> [--line <number>] [--summary <text>]',
  ].join('\n');
}

const entryPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (entryPath && import.meta.url === entryPath) {
  runCli().then((code) => {
    process.exitCode = code;
  });
}
