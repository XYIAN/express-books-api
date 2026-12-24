import { readFileSync } from 'node:fs';
import { Validator } from '@seriousme/openapi-schema-validator';
import type { Response } from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { OpenApiDocument } from './openapi-document.ts';
import { anotherBook, createBook, createTestClient, validBook } from './test-client.ts';

const source = readFileSync(new URL('../../openapi.yaml', import.meta.url), 'utf8');

interface Exchange {
  operation: string;
  send: (client: ReturnType<typeof createTestClient>, id: string) => PromiseLike<Response>;
}

const oversizedBook = { ...validBook, title: 'x'.repeat(200_000) };

const exchanges: Record<string, Exchange[]> = {
  '200': [
    { operation: 'GET /books', send: (client) => client.get('/books') },
    { operation: 'GET /books/{id}', send: (client, id) => client.get(`/books/${id}`) },
    {
      operation: 'PUT /books/{id}',
      send: (client, id) => client.put(`/books/${id}`).send(anotherBook),
    },
  ],
  '201': [{ operation: 'POST /books', send: (client) => client.post('/books').send(anotherBook) }],
  '204': [{ operation: 'DELETE /books/{id}', send: (client, id) => client.delete(`/books/${id}`) }],
  '400': [
    { operation: 'GET /books', send: (client) => client.get('/books?page=0') },
    { operation: 'POST /books', send: (client) => client.post('/books').send({}) },
    { operation: 'PUT /books/{id}', send: (client, id) => client.put(`/books/${id}`).send({}) },
  ],
  '404': [
    { operation: 'GET /books/{id}', send: (client) => client.get('/books/missing') },
    {
      operation: 'PUT /books/{id}',
      send: (client) => client.put('/books/missing').send(anotherBook),
    },
    { operation: 'DELETE /books/{id}', send: (client) => client.delete('/books/missing') },
  ],
  '409': [
    { operation: 'POST /books', send: (client) => client.post('/books').send(validBook) },
    {
      operation: 'PUT /books/{id}',
      send: async (client, id) => {
        await createBook(client, anotherBook);
        return client.put(`/books/${id}`).send(anotherBook);
      },
    },
  ],
  '413': [
    { operation: 'POST /books', send: (client) => client.post('/books').send(oversizedBook) },
    {
      operation: 'PUT /books/{id}',
      send: (client, id) => client.put(`/books/${id}`).send(oversizedBook),
    },
  ],
};

const cases = Object.entries(exchanges).flatMap(([status, group]) =>
  group.map((exchange) => ({ ...exchange, status })),
);

describe('openapi.yaml', () => {
  let document: OpenApiDocument;

  beforeAll(() => {
    document = new OpenApiDocument(parse(source));
  });

  it('is a valid OpenAPI document', async () => {
    const result = await new Validator().validate(source);
    expect(result).toMatchObject({ valid: true });
  });

  it('is served by the API it describes', async () => {
    const response = await createTestClient().get('/openapi.yaml');
    expect(response.status).toBe(200);
    expect(response.text ? response.text : String(response.body)).toBe(source);
  });

  it('describes exactly the answers tested below', () => {
    const tested = cases.map(({ operation, status }) => `${operation} ${status}`);
    expect(document.listResponses().sort()).toEqual(tested.sort());
  });

  it.each(cases)(
    'describes the $status answer of $operation',
    async ({ operation, status, send }) => {
      const client = createTestClient();
      const { id } = await createBook(client);

      const response = await send(client, id);

      expect(String(response.status)).toBe(status);
      expect(document.findMismatches(operation, response)).toEqual([]);
    },
  );

  it('gives an example book that the API accepts', async () => {
    const response = await createTestClient()
      .post('/books')
      .send(document.exampleOf('BookDetails'));
    expect(response.status).toBe(201);
  });
});
