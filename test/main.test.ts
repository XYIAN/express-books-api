import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { expect, it } from 'vitest';

it('starts from the command line and exits cleanly on SIGTERM', async () => {
  const child = spawn(process.execPath, ['src/main.ts'], { env: { ...process.env, PORT: '0' } });
  const [output] = (await once(child.stdout, 'data')) as [Buffer];
  const url = /http:\/\/localhost:\d+/.exec(output.toString())?.[0] ?? '';
  expect((await fetch(`${url}/books`)).status).toBe(200);

  child.kill('SIGTERM');
  const [exitCode] = (await once(child, 'exit')) as [number | null];
  expect(exitCode).toBe(0);
});
