import { randomUUID } from 'node:crypto';
import type { Book, BookDetails } from './book.ts';
import type { BookFilter, BookPage, BookRepository, PageWindow } from './book-repository.ts';

export class BookNotFoundError extends Error {
  override readonly name = 'BookNotFoundError';

  constructor(id: string) {
    super(`There is no book with id ${id}.`);
  }
}

export class BookService {
  readonly #repository: BookRepository;

  constructor(repository: BookRepository) {
    this.#repository = repository;
  }

  list(filter: BookFilter, window: PageWindow): Promise<BookPage> {
    return this.#repository.list(filter, window);
  }

  async get(id: string): Promise<Book> {
    const book = await this.#repository.findById(id);
    if (!book) throw new BookNotFoundError(id);
    return book;
  }

  async create(details: BookDetails): Promise<Book> {
    const book = { id: randomUUID(), ...details };
    await this.#repository.add(book);
    return book;
  }

  async replace(id: string, details: BookDetails): Promise<Book> {
    const book = { id, ...details };
    if (!(await this.#repository.replace(book))) throw new BookNotFoundError(id);
    return book;
  }

  async remove(id: string): Promise<void> {
    if (!(await this.#repository.remove(id))) throw new BookNotFoundError(id);
  }
}
