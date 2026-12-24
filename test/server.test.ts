import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import supertest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SqliteBookRepository } from '../src/books/sqlite-book-repository.ts';
import { type RunningServer, startServer } from '../src/server.ts';
import { validBook } from './http/test-client.ts';

describe('startServer', () => {
  let directory: string;
  let running: RunningServer[];

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'books-server-'));
    running = [];
  });

  afterEach(async () => {
    await Promise.all(running.map((server) => server.stop()));
    rmSync(directory, { recursive: true });
  });

  async function start(databasePath?: string, port = 0): Promise<RunningServer> {
    const server = await startServer({ port, databasePath });
    running.push(server);
    return server;
  }

  it('keeps books between restarts when it has a database file', async () => {
    const databasePath = join(directory, 'books.sqlite');
    const first = await start(databasePath);
    await supertest(first.url).post('/books').send(validBook).expect(201);
    await running.pop()?.stop();

    const second = await start(databasePath);
    const response = await supertest(second.url).get('/books');
    expect(response.body).toMatchObject({ total: 1 });
  });

  it('keeps books in memory only when it has no database file', async () => {
    const first = await start();
    await supertest(first.url).post('/books').send(validBook).expect(201);

    const second = await start();
    const response = await supertest(second.url).get('/books');
    expect(response.body).toMatchObject({ total: 0 });
  });

  it('stops accepting requests after stop', async () => {
    const server = await start();
    await running.pop()?.stop();
    await expect(fetch(server.url)).rejects.toThrow();
  });

  it('closes the database file on stop', async () => {
    const close = vi.spyOn(SqliteBookRepository.prototype, 'close');
    await start(join(directory, 'books.sqlite'));
    expect(close).not.toHaveBeenCalled();
    await running.pop()?.stop();
    expect(close).toHaveBeenCalledOnce();
  });

  it('can be stopped twice, as when two signals arrive', async () => {
    const server = await start(join(directory, 'books.sqlite'));
    await expect(Promise.all([server.stop(), server.stop()])).resolves.toBeDefined();
  });

  it('fails when the port is taken', async () => {
    const { url } = await start();
    await expect(start(undefined, Number(new URL(url).port))).rejects.toThrow('EADDRINUSE');
  });
});
