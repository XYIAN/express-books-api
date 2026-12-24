import supertest from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.ts';
import { BookService } from '../../src/books/book-service.ts';
import { InMemoryBookRepository } from '../../src/books/in-memory-book-repository.ts';
import { createTestClient, validBook } from './test-client.ts';

describe('error responses', () => {
  it('answers 404 with a problem document for an unknown path', async () => {
    const response = await createTestClient().get('/films');
    expect(response.status).toBe(404);
    expect(response.type).toBe('application/problem+json');
    expect(response.body).toMatchObject({ detail: 'There is nothing at GET /films.' });
  });

  it('answers 400 when the body is not valid JSON', async () => {
    const response = await createTestClient().post('/books').type('json').send('{"title":');
    expect(response.status).toBe(400);
    expect(response.type).toBe('application/problem+json');
    expect(response.body).toMatchObject({ detail: 'The request body is not valid JSON.' });
  });

  it('answers 413 when the body is too large', async () => {
    const response = await createTestClient()
      .post('/books')
      .send({ ...validBook, title: 'x'.repeat(200_000) });
    expect(response.status).toBe(413);
    expect(response.type).toBe('application/problem+json');
  });

  it('answers 400 when the path cannot be decoded', async () => {
    const response = await createTestClient().get('/books/%E0%A4%A');
    expect(response.status).toBe(400);
    expect(response.type).toBe('application/problem+json');
  });

  it('logs an unexpected error and hides its message from the client', async () => {
    const failure = new Error('disk is full at /var/data');
    const repository = new InMemoryBookRepository();
    vi.spyOn(repository, 'findById').mockRejectedValue(failure);
    const logError = vi.fn();
    const client = supertest(createApp(new BookService(repository), logError));

    const response = await client.get('/books/any');

    expect(response.status).toBe(500);
    expect(response.type).toBe('application/problem+json');
    expect(response.text).not.toContain('disk is full');
    expect(logError).toHaveBeenCalledExactlyOnceWith(failure);
  });

  it('does not log errors caused by the client', async () => {
    const logError = vi.fn();
    const client = supertest(createApp(new BookService(new InMemoryBookRepository()), logError));
    await client.get('/books/missing').expect(404);
    expect(logError).not.toHaveBeenCalled();
  });

  it('does not advertise the framework', async () => {
    const response = await createTestClient().get('/books');
    expect(response.headers).not.toHaveProperty('x-powered-by');
  });
});
