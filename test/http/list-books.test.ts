import { beforeEach, describe, expect, it } from 'vitest';
import { anotherBook, createBook, createTestClient, validBook } from './test-client.ts';

describe('GET /books', () => {
  let client: ReturnType<typeof createTestClient>;

  beforeEach(async () => {
    client = createTestClient();
    await createBook(client, validBook);
    await createBook(client, anotherBook);
  });

  it('returns the first page with paging details', async () => {
    const response = await client.get('/books');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      items: [{ title: validBook.title }, { title: anotherBook.title }],
      page: 1,
      pageSize: 20,
      total: 2,
    });
  });

  it('returns the page that was asked for', async () => {
    const response = await client.get('/books').query({ page: 2, pageSize: 1 });
    expect(response.body).toMatchObject({
      items: [{ title: anotherBook.title }],
      page: 2,
      pageSize: 1,
      total: 2,
    });
  });

  it('filters by author and by year', async () => {
    const byAuthor = await client.get('/books').query({ author: 'fowler' });
    expect(byAuthor.body).toMatchObject({ items: [{ title: anotherBook.title }], total: 1 });

    const byYear = await client.get('/books').query({ publishedFrom: 2000, publishedTo: 2010 });
    expect(byYear.body).toMatchObject({ items: [{ title: validBook.title }], total: 1 });
  });

  it('accepts a range of a single year', async () => {
    const response = await client.get('/books').query({ publishedFrom: 2018, publishedTo: 2018 });
    expect(response.body).toMatchObject({ items: [{ title: anotherBook.title }], total: 1 });
  });

  it.each([
    ['page', 'page=0'],
    ['page', 'page=two'],
    ['page', 'page=1&page=2'],
    ['page', 'page=99999999999999999999'],
    ['pageSize', 'pageSize=101'],
    ['pageSize', 'pageSize='],
    ['publishedFrom', 'publishedFrom=-5'],
    ['publishedTo', 'publishedFrom=2010&publishedTo=2000'],
  ])('answers 400 and names %s for ?%s', async (path, query) => {
    const response = await client.get(`/books?${query}`);
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ errors: [{ path }] });
  });

  it('answers 400 for a misspelled filter instead of ignoring it', async () => {
    const response = await client.get('/books').query({ auther: 'fowler' });
    expect(response.status).toBe(400);
  });
});
