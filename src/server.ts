import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';
import { BookService } from './books/book-service.ts';
import { InMemoryBookRepository } from './books/in-memory-book-repository.ts';
import { SqliteBookRepository } from './books/sqlite-book-repository.ts';
import type { Config } from './config.ts';

export interface RunningServer {
  url: string;
  stop(): Promise<void>;
}

export async function startServer({ port, databasePath }: Config): Promise<RunningServer> {
  const database = databasePath === undefined ? undefined : new SqliteBookRepository(databasePath);
  const repository = database ?? new InMemoryBookRepository();
  const server = createServer(createApp(new BookService(repository)));

  server.listen(port);
  await once(server, 'listening');

  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    async stop() {
      server.close();
      await once(server, 'close');
      database?.close();
    },
  };
}
