import { describe, expect, it } from 'vitest';
import { createTestClient, validBook } from './test-client.ts';

interface ValidationProblem {
  detail: string;
  errors: { path: string; message: string }[];
}

async function postInvalid(body: object): Promise<ValidationProblem> {
  const response = await createTestClient().post('/books').send(body);
  expect(response.status).toBe(400);
  expect(response.type).toBe('application/problem+json');
  return response.body as ValidationProblem;
}

describe('book validation', () => {
  it.each([
    ['title', { ...validBook, title: '   ' }],
    ['title', { ...validBook, title: 'x'.repeat(301) }],
    ['title', { ...validBook, title: 'broken \ud800 text' }],
    ['author', { ...validBook, author: '' }],
    ['author', { ...validBook, author: 42 }],
    ['isbn', { ...validBook, isbn: '978-0-13-235088-5' }],
    ['publishedYear', { ...validBook, publishedYear: 2008.5 }],
    ['publishedYear', { ...validBook, publishedYear: 0 }],
    ['publishedYear', { ...validBook, publishedYear: 10_000 }],
    ['publishedYear', { ...validBook, publishedYear: '2008' }],
  ])('names %s when it is not acceptable', async (path, body) => {
    const problem = await postInvalid(body);
    expect(problem.errors.map((error) => error.path)).toEqual([path]);
  });

  it('reports every problem in one answer', async () => {
    const problem = await postInvalid({});
    expect(problem.detail).toBe('The request is not valid.');
    expect(problem.errors.map((error) => error.path)).toEqual([
      'title',
      'author',
      'isbn',
      'publishedYear',
    ]);
  });

  it('explains what is wrong with an ISBN', async () => {
    const problem = await postInvalid({ ...validBook, isbn: '123' });
    expect(problem.errors).toEqual([{ path: 'isbn', message: 'Must be a valid ISBN-13.' }]);
  });

  it('refuses fields it does not know, such as an id chosen by the client', async () => {
    const problem = await postInvalid({ ...validBook, id: 'mine' });
    expect(problem.errors[0]?.message).toContain('id');
  });

  it('refuses an empty body', async () => {
    expect((await createTestClient().post('/books').type('json')).status).toBe(400);
  });

  it('trims spaces around text', async () => {
    const response = await createTestClient()
      .post('/books')
      .send({ ...validBook, title: '  Clean Code ' });
    expect(response.body).toMatchObject({ title: 'Clean Code' });
  });

  it('stores accents in one form, so both spellings of a name are found', async () => {
    const client = createTestClient();
    const author = 'Émile Zola';
    await client
      .post('/books')
      .send({ ...validBook, author: author.normalize('NFD') })
      .expect(201);
    for (const form of ['NFC', 'NFD']) {
      const response = await client.get('/books').query({ author: author.normalize(form) });
      expect(response.body).toMatchObject({ items: [{ author }], total: 1 });
    }
  });
});
