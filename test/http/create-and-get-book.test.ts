import { describe, expect, it } from 'vitest';
import { createBook, createTestClient, validBook } from './test-client.ts';

describe('POST /books', () => {
  it('returns the new book with an id and a normalised ISBN', async () => {
    const response = await createTestClient().post('/books').send(validBook);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      ...validBook,
      isbn: '9780132350884',
      id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    });
  });

  it('says where the new book can be read', async () => {
    const client = createTestClient();
    const created = await client.post('/books').send(validBook);
    const read = await client.get(created.get('Location') ?? '');
    expect(read.status).toBe(200);
    expect(read.body).toEqual(created.body);
  });

  it('answers 409 when the ISBN is already stored', async () => {
    const client = createTestClient();
    await createBook(client);
    const response = await client.post('/books').send(validBook);
    expect(response.status).toBe(409);
    expect(response.type).toBe('application/problem+json');
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Conflict',
      status: 409,
      detail: 'A book with ISBN 9780132350884 already exists.',
    });
  });
});

describe('GET /books/:id', () => {
  it('answers 404 with a problem document for an unknown id', async () => {
    const response = await createTestClient().get('/books/missing');
    expect(response.status).toBe(404);
    expect(response.type).toBe('application/problem+json');
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'There is no book with id missing.',
    });
  });
});
