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

  it.each(['text/plain', 'application/x-www-form-urlencoded', 'application/json; charset=latin1'])(
    'answers 415 when the body is sent as %s',
    async (contentType) => {
      const response = await createTestClient()
        .post('/books')
        .set('Content-Type', contentType)
        .send(JSON.stringify(validBook));
      expect(response.status).toBe(415);
      expect(response.type).toBe('application/problem+json');
    },
  );

  it.each([
    ['patch', '/books', 'GET, HEAD, POST, OPTIONS'],
    ['patch', '/books/any', 'GET, HEAD, PUT, DELETE, OPTIONS'],
  ] as const)('answers 405 to %s %s and lists what is allowed', async (method, path, allowed) => {
    const response = await createTestClient()[method](path);
    expect(response.status).toBe(405);
    expect(response.type).toBe('application/problem+json');
    expect(response.get('Allow')).toBe(allowed);
  });

  it('answers OPTIONS with the allowed methods', async () => {
    const response = await createTestClient().options('/books');
    expect(response.status).toBe(204);
    expect(response.get('Allow')).toBe('GET, HEAD, POST, OPTIONS');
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

  it('hides an unexpected error even when a library gave it a status', async () => {
    const failure = Object.assign(new Error('replica db-2 is down'), { status: 503 });
    const repository = new InMemoryBookRepository();
    vi.spyOn(repository, 'findById').mockRejectedValue(failure);
    const response = await supertest(createApp(new BookService(repository), vi.fn())).get(
      '/books/any',
    );
    expect(response.status).toBe(500);
    expect(response.text).not.toContain('db-2');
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
