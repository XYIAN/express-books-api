import supertest, { type Response } from 'supertest';
import { createApp } from '../../src/app.ts';
import { BookService } from '../../src/books/book-service.ts';
import { InMemoryBookRepository } from '../../src/books/in-memory-book-repository.ts';

export const validBook = {
  title: 'Clean Code',
  author: 'Robert C. Martin',
  isbn: '978-0-13-235088-4',
  publishedYear: 2008,
};

export const anotherBook = {
  title: 'Refactoring',
  author: 'Martin Fowler',
  isbn: '978-0-13-475759-9',
  publishedYear: 2018,
};

export function createTestClient() {
  return supertest(createApp(new BookService(new InMemoryBookRepository())));
}

export async function createBook(
  client: ReturnType<typeof createTestClient>,
  book: object = validBook,
): Promise<{ id: string }> {
  const response: Response = await client.post('/books').send(book).expect(201);
  return response.body as { id: string };
}
