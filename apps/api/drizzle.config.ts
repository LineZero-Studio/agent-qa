import { defineConfig } from 'drizzle-kit';
import { loadEnvFiles } from './src/load-env-files.js';

loadEnvFiles();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://agent_qa:agent_qa@localhost:5432/agent_qa',
  },
});
