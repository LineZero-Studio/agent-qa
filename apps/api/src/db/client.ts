import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { loadEnv } from '../env.js';
import * as schema from './schema.js';

type DbClient = ReturnType<typeof drizzle<typeof schema>>;

let cachedDb: DbClient | null = null;

export function getDb() {
  if (cachedDb) return cachedDb;

  const env = loadEnv();

  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required for database access.');
  }

  const sql = neon(env.DATABASE_URL);
  cachedDb = drizzle(sql, { schema });

  return cachedDb;
}
