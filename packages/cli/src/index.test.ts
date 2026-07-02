import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Note } from '@agent-qa/core';
import { runCli } from './index.js';

const token = 'aq_abcdefghijklmnopqrstuvwxyz';
const now = new Date().toISOString();
const note: Note = {
  id: 'note_1',
  collectionId: 'collection_1',
  kind: 'page',
  status: 'open',
  body: 'Page feels cramped.',
  pageUrl: 'https://example.com/pricing',
  createdAt: now,
  updatedAt: now,
};
let tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
  tempDirs = [];
});

async function createTempDir() {
  const dir = await mkdtemp(join(tmpdir(), 'agent-qa-cli-'));
  tempDirs.push(dir);
  return dir;
}

async function writeConfig(dir: string) {
  await mkdir(join(dir, '.agent-qa'));
  await writeFile(
    join(dir, '.agent-qa', 'config.json'),
    JSON.stringify({ apiUrl: 'https://api.example.test', collectionToken: token }),
    'utf8',
  );
}

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

describe('agent-qa cli', () => {
  it('initializes local config', async () => {
    const cwd = await createTempDir();
    const stdout = vi.fn();

    await expect(
      runCli(['init', '--collection', token, '--api-url', 'https://api.example.test'], {
        cwd,
        stdout,
        stderr: vi.fn(),
      }),
    ).resolves.toBe(0);

    await expect(readFile(join(cwd, '.agent-qa', 'config.json'), 'utf8')).resolves.toContain(token);
    expect(stdout.mock.calls[0]?.[0]).toContain('.agent-qa');
  });

  it('uses INIT_CWD as the command directory for package-script execution', async () => {
    const cwd = await createTempDir();
    const stdout = vi.fn();

    await expect(
      runCli(['init', '--collection', token, '--api-url', 'https://api.example.test'], {
        env: { INIT_CWD: cwd },
        stdout,
        stderr: vi.fn(),
      }),
    ).resolves.toBe(0);

    await expect(readFile(join(cwd, '.agent-qa', 'config.json'), 'utf8')).resolves.toContain(token);
    expect(stdout.mock.calls[0]?.[0]).toContain(cwd);
  });

  it('lists open notes through the agent client', async () => {
    const cwd = await createTempDir();
    await writeConfig(cwd);
    const stdout = vi.fn();
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ notes: [note, { ...note, id: 'note_2', status: 'verified' }] }),
    );

    await expect(
      runCli(['list'], {
        cwd,
        stdout,
        stderr: vi.fn(),
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toBe(0);

    expect(stdout.mock.calls[0]?.[0]).toContain('note_1');
    expect(stdout.mock.calls[0]?.[0]).not.toContain('note_2');
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(`https://api.example.test/v1/agent/collections/${token}/notes`);
  });

  it('marks notes attempted', async () => {
    const cwd = await createTempDir();
    await writeConfig(cwd);
    const stdout = vi.fn();
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({
        update: {
          id: 'update_1',
          noteId: note.id,
          status: 'attempted',
          body: 'Fixed spacing.',
          createdAt: now,
        },
      }),
    );

    await expect(
      runCli(['attempted', note.id, '--body', 'Fixed spacing.'], {
        cwd,
        stdout,
        stderr: vi.fn(),
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toBe(0);

    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ status: 'attempted', body: 'Fixed spacing.' }),
    });
  });
});
