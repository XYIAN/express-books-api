import { randomUUID } from 'node:crypto';
import type { Book, BookDetails } from './book.ts';
import type { BookRepository } from './book-repository.ts';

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
}
