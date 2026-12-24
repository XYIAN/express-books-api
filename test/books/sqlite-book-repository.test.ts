import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SqliteBookRepository } from '../../src/books/sqlite-book-repository.ts';
import { cleanCode } from './book-fixtures.ts';
import { describeBookRepositoryContract } from './book-repository-contract.ts';

describeBookRepositoryContract('SqliteBookRepository', () => new SqliteBookRepository(':memory:'));

describe('SqliteBookRepository', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'books-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it('keeps books after the file is closed and opened again', async () => {
    const path = join(directory, 'books.sqlite');
    const first = new SqliteBookRepository(path);
    await first.add(cleanCode);
    first.close();

    const second = new SqliteBookRepository(path);
    expect(await second.findById(cleanCode.id)).toEqual(cleanCode);
    second.close();
  });

  it('passes on database errors that are not about a duplicate ISBN', async () => {
    const repository = new SqliteBookRepository(':memory:');
    repository.close();
    await expect(repository.add(cleanCode)).rejects.toThrow('database is not open');
  });
});
