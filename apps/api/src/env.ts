import { z } from 'zod';
import { loadEnvFiles } from './load-env-files.js';

loadEnvFiles();

const envSchema = z.object({
  NODE_ENV: z.string().optional(),
  PORT: z.coerce.number().int().positive().default(8787),
  DATABASE_URL: z.string().min(1).optional(),
  AGENT_QA_ALLOWED_ORIGINS: z.string().optional(),
});

export type ApiEnv = z.infer<typeof envSchema> & {
  allowedOrigins: string[];
};

export function loadEnv(input: NodeJS.ProcessEnv = process.env): ApiEnv {
  const parsed = envSchema.parse(input);

  return {
    ...parsed,
    allowedOrigins: parseAllowedOrigins(parsed.AGENT_QA_ALLOWED_ORIGINS),
  };
}

function parseAllowedOrigins(value: string | undefined) {
  return (
    value
      ?.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean) ?? []
  );
}
