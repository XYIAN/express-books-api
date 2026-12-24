import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import type { Book } from './book.ts';
import {
  type BookFilter,
  type BookPage,
  type BookRepository,
  DuplicateIsbnError,
  type PageWindow,
} from './book-repository.ts';

// author_search holds the lower-cased author because SQLite only folds ASCII letters.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS books (
    position INTEGER PRIMARY KEY,
    id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    author_search TEXT NOT NULL,
    isbn TEXT NOT NULL UNIQUE,
    published_year INTEGER NOT NULL
  ) STRICT
`;

const MATCHES_FILTER = `
  ($author IS NULL OR instr(author_search, $author) > 0)
  AND ($publishedFrom IS NULL OR published_year >= $publishedFrom)
  AND ($publishedTo IS NULL OR published_year <= $publishedTo)
`;

export class SqliteBookRepository implements BookRepository {
  readonly #database: DatabaseSync;

  constructor(path: string) {
    this.#database = openDatabase(path);
    this.#database.exec(SCHEMA);
  }

  close(): void {
    this.#database.close();
  }

  async list(filter: BookFilter, { offset, limit }: PageWindow): Promise<BookPage> {
    const parameters = {
      author: filter.author?.toLowerCase() ?? null,
      publishedFrom: filter.publishedFrom ?? null,
      publishedTo: filter.publishedTo ?? null,
    };
    const count = this.#database
      .prepare(`SELECT count(*) AS total FROM books WHERE ${MATCHES_FILTER}`)
      .get(parameters);
    const rows = this.#database
      .prepare(
        `SELECT * FROM books WHERE ${MATCHES_FILTER} ORDER BY position LIMIT $limit OFFSET $offset`,
      )
      .all({ ...parameters, limit, offset });
    return { books: rows.map(toBook), total: Number(count?.total) };
  }

  async findById(id: string): Promise<Book | undefined> {
    const row = this.#database.prepare('SELECT * FROM books WHERE id = ?').get(id);
    return row && toBook(row);
  }

  async add(book: Book): Promise<void> {
    this.#write(
      `INSERT INTO books (id, title, author, author_search, isbn, published_year)
       VALUES ($id, $title, $author, $authorSearch, $isbn, $publishedYear)`,
      book,
    );
  }

  async replace(book: Book): Promise<boolean> {
    return this.#write(
      `UPDATE books
       SET title = $title, author = $author, author_search = $authorSearch,
           isbn = $isbn, published_year = $publishedYear
       WHERE id = $id`,
      book,
    );
  }

  async remove(id: string): Promise<boolean> {
    return this.#database.prepare('DELETE FROM books WHERE id = ?').run(id).changes === 1;
  }

  #write(sql: string, book: Book): boolean {
    try {
      const statement = this.#database.prepare(sql);
      return statement.run({ ...book, authorSearch: book.author.toLowerCase() }).changes === 1;
    } catch (error) {
      if (isDuplicateIsbn(error)) throw new DuplicateIsbnError(book.isbn);
      throw error;
    }
  }
}

function openDatabase(path: string): DatabaseSync {
  try {
    return new DatabaseSync(path);
  } catch (cause) {
    throw new Error(`Cannot open the database file ${path}.`, { cause });
  }
}

function toBook(row: Record<string, SQLOutputValue>): Book {
  return {
    id: String(row.id),
    title: String(row.title),
    author: String(row.author),
    isbn: String(row.isbn),
    publishedYear: Number(row.published_year),
  };
}

function isDuplicateIsbn(error: unknown): boolean {
  return error instanceof Error && error.message.includes('UNIQUE constraint failed: books.isbn');
}
