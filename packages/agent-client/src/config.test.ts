import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { findAgentQaConfig, resolveAgentQaConfig } from './index.js';

const token = 'aq_abcdefghijklmnopqrstuvwxyz';
let tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
  tempDirs = [];
});

async function createTempRepo() {
  const dir = await mkdtemp(join(tmpdir(), 'agent-qa-'));
  tempDirs.push(dir);
  await mkdir(join(dir, '.agent-qa'));
  return dir;
}

async function writeConfig(dir: string, config: unknown) {
  await writeFile(join(dir, '.agent-qa', 'config.json'), JSON.stringify(config), 'utf8');
}

describe('agent qa config resolution', () => {
  it('reads repo-local config files', async () => {
    const dir = await createTempRepo();
    await writeConfig(dir, {
      apiUrl: 'http://localhost:8787/',
      collectionToken: token,
    });

    await expect(resolveAgentQaConfig({ cwd: dir, env: {} })).resolves.toMatchObject({
      apiUrl: 'http://localhost:8787',
      collectionToken: token,
      configPath: join(dir, '.agent-qa', 'config.json'),
    });
  });

  it('walks up from nested working directories', async () => {
    const dir = await createTempRepo();
    const nested = join(dir, 'app', 'src');
    await mkdir(nested, { recursive: true });
    await writeConfig(dir, {
      apiUrl: 'https://agent-qa.example.test',
      collectionToken: token,
    });

    await expect(findAgentQaConfig(nested)).resolves.toBe(join(dir, '.agent-qa', 'config.json'));
  });

  it('uses environment variables as overrides', async () => {
    const dir = await createTempRepo();
    await writeConfig(dir, {
      apiUrl: 'https://file.example.test',
      collectionToken: token,
    });

    await expect(
      resolveAgentQaConfig({
        cwd: dir,
        env: {
          AGENT_QA_API_URL: 'https://env.example.test/',
          AGENT_QA_COLLECTION_TOKEN: 'aq_zyxwvutsrqponmlkjihgfedcba',
        },
      }),
    ).resolves.toMatchObject({
      apiUrl: 'https://env.example.test',
      collectionToken: 'aq_zyxwvutsrqponmlkjihgfedcba',
    });
  });

  it('returns actionable errors for missing config', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'agent-qa-empty-'));
    tempDirs.push(dir);

    await expect(resolveAgentQaConfig({ cwd: dir, env: {} })).rejects.toMatchObject({
      code: 'missing_config',
      message: expect.stringContaining('agent-qa init --collection <token> --api-url <url>'),
    });
  });

  it('validates collection tokens', async () => {
    const dir = await createTempRepo();
    await writeConfig(dir, {
      apiUrl: 'https://agent-qa.example.test',
      collectionToken: 'not-a-token',
    });

    await expect(resolveAgentQaConfig({ cwd: dir, env: {} })).rejects.toMatchObject({
      code: 'invalid_collection_token',
    });
  });
});
