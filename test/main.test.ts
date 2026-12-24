import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { describe, expect, it, onTestFinished } from 'vitest';

const project = join(import.meta.dirname, '..');

function startProcess(environment: Record<string, string>, directory = project) {
  const child = spawn(process.execPath, ['src/main.ts'], {
    cwd: directory,
    env: { ...process.env, PORT: '0', ...environment },
  });
  onTestFinished(() => {
    child.kill('SIGKILL');
  });
  return child;
}

async function readUrl(child: ReturnType<typeof startProcess>): Promise<string> {
  const [output] = (await once(child.stdout, 'data')) as [Buffer];
  return /http:\/\/localhost:\d+/.exec(output.toString())?.[0] ?? '';
}

async function waitForExit(child: ChildProcess): Promise<number | null> {
  const [exitCode] = (await once(child, 'exit')) as [number | null];
  return exitCode;
}

function copyProjectToHiddenDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), '.books-'));
  onTestFinished(() => {
    rmSync(directory, { recursive: true });
  });
  for (const path of ['src', 'openapi.yaml', 'package.json']) {
    cpSync(join(project, path), join(directory, path), { recursive: true });
  }
  symlinkSync(join(project, 'node_modules'), join(directory, 'node_modules'));
  return directory;
}

describe('the command line', () => {
  it('starts the API and exits cleanly on SIGTERM', async () => {
    const child = startProcess({});
    const url = await readUrl(child);
    expect((await fetch(`${url}/books`)).status).toBe(200);

    child.kill('SIGTERM');
    expect(await waitForExit(child)).toBe(0);
  });

  it('serves its OpenAPI document from a hidden directory too', async () => {
    const url = await readUrl(startProcess({}, copyProjectToHiddenDirectory()));
    expect((await fetch(`${url}/openapi.yaml`)).status).toBe(200);
  });

  it.each([
    ['PORT', 'http'],
    ['DATABASE_PATH', '/no/such/directory/books.sqlite'],
  ])('explains a bad %s without a stack trace', async (name, value) => {
    const child = startProcess({ [name]: value });
    const [message, exitCode] = await Promise.all([text(child.stderr), waitForExit(child)]);
    expect(exitCode).toBe(1);
    expect(message).toContain(name === 'PORT' ? name : value);
    expect(message).not.toMatch(/^\s+at /m);
  });
});
