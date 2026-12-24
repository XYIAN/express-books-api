import { beforeEach, describe, expect, it } from 'vitest';
import { anotherBook, createBook, createTestClient } from './test-client.ts';

describe('changing a stored book', () => {
  let client: ReturnType<typeof createTestClient>;
  let id: string;

  beforeEach(async () => {
    client = createTestClient();
    ({ id } = await createBook(client));
  });

  describe('PUT /books/:id', () => {
    it('replaces every field and keeps the id', async () => {
      const response = await client.put(`/books/${id}`).send(anotherBook);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ...anotherBook, isbn: '9780134757599', id });
      expect((await client.get(`/books/${id}`)).body).toEqual(response.body);
    });

    it('refuses a partial book, because PUT replaces the whole book', async () => {
      const response = await client.put(`/books/${id}`).send({ title: 'Only a title' });
      expect(response.status).toBe(400);
    });

    it('answers 409 when the ISBN belongs to another book', async () => {
      await createBook(client, anotherBook);
      const response = await client.put(`/books/${id}`).send(anotherBook);
      expect(response.status).toBe(409);
    });

    it('answers 404 for an unknown id and does not create the book', async () => {
      const response = await client.put('/books/missing').send(anotherBook);
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ detail: 'There is no book with id missing.' });
      expect((await client.get('/books')).body).toMatchObject({ total: 1 });
    });
  });

  describe('DELETE /books/:id', () => {
    it('removes the book and answers with no body', async () => {
      const response = await client.delete(`/books/${id}`);
      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect((await client.get(`/books/${id}`)).status).toBe(404);
    });

    it('answers 404 for an unknown id', async () => {
      const response = await client.delete('/books/missing');
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ detail: 'There is no book with id missing.' });
    });
  });
});
