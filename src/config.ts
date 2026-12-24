import { z } from 'zod';

export interface Config {
  port: number;
  databasePath: string | undefined;
}

const environmentSchema = z.object({
  PORT: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().max(65_535)).default(3000),
  DATABASE_PATH: z.string().min(1).optional(),
});

export function readConfig(environment: NodeJS.ProcessEnv): Config {
  const { success, data, error } = environmentSchema.safeParse(environment);
  if (!success) throw new Error(`Invalid settings:\n${z.prettifyError(error)}`);
  return { port: data.PORT, databasePath: data.DATABASE_PATH };
}
