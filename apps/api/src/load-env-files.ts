import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';

export function loadEnvFiles(cwd = process.cwd()) {
  const candidates = [
    resolve(cwd, '.env.local'),
    resolve(cwd, '.env'),
    resolve(cwd, '../../.env.local'),
    resolve(cwd, '../../.env'),
  ];

  for (const path of candidates) {
    if (existsSync(path)) {
      config({ path });
    }
  }
}
