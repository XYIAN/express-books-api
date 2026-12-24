import type { Book } from './book.ts';
import {
  type BookFilter,
  type BookPage,
  type BookRepository,
  DuplicateIsbnError,
  type PageWindow,
} from './book-repository.ts';

export class InMemoryBookRepository implements BookRepository {
  readonly #books = new Map<string, Book>();

  async list(filter: BookFilter, { offset, limit }: PageWindow): Promise<BookPage> {
    const matches = [...this.#books.values()].filter((book) => matchesFilter(book, filter));
    return {
      books: matches.slice(offset, offset + limit).map((book) => ({ ...book })),
      total: matches.length,
    };
  }

  async findById(id: string): Promise<Book | undefined> {
    const book = this.#books.get(id);
    return book && { ...book };
  }

  async add(book: Book): Promise<void> {
    this.#rejectDuplicateIsbn(book);
    this.#books.set(book.id, { ...book });
  }

  async replace(book: Book): Promise<boolean> {
    if (!this.#books.has(book.id)) return false;
    this.#rejectDuplicateIsbn(book);
    this.#books.set(book.id, { ...book });
    return true;
  }

  async remove(id: string): Promise<boolean> {
    return this.#books.delete(id);
  }

  #rejectDuplicateIsbn({ id, isbn }: Book): void {
    const isTaken = this.#books.values().some((other) => other.isbn === isbn && other.id !== id);
    if (isTaken) throw new DuplicateIsbnError(isbn);
  }
}

function matchesFilter(book: Book, { author, publishedFrom, publishedTo }: BookFilter): boolean {
  return (
    (author === undefined || book.author.toLowerCase().includes(author.toLowerCase())) &&
    (publishedFrom === undefined || book.publishedYear >= publishedFrom) &&
    (publishedTo === undefined || book.publishedYear <= publishedTo)
  );
}
