import type { Book } from './book.ts';

export interface BookFilter {
  author?: string | undefined;
  publishedFrom?: number | undefined;
  publishedTo?: number | undefined;
}

export interface PageWindow {
  offset: number;
  limit: number;
}

export interface BookPage {
  books: Book[];
  total: number;
}

export interface BookRepository {
  /** Returns matching books in the order they were added. */
  list(filter: BookFilter, window: PageWindow): Promise<BookPage>;
  findById(id: string): Promise<Book | undefined>;
  /** Rejects with DuplicateIsbnError when another book has the same ISBN. */
  add(book: Book): Promise<void>;
  /** Resolves to false when there is no book with this id. Rejects like `add`. */
  replace(book: Book): Promise<boolean>;
  /** Resolves to false when there is no book with this id. */
  remove(id: string): Promise<boolean>;
}

export class DuplicateIsbnError extends Error {
  override readonly name = 'DuplicateIsbnError';

  constructor(isbn: string) {
    super(`A book with ISBN ${isbn} already exists.`);
  }
}
