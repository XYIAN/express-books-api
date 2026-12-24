import { Router } from 'express';
import { bookDetailsSchema, listBooksQuerySchema } from './book-schemas.ts';
import type { BookService } from './book-service.ts';

export function createBookRoutes(service: BookService): Router {
  const routes = Router();

  routes.get('/', async (request, response) => {
    const { page, pageSize, ...filter } = listBooksQuerySchema.parse(request.query);
    const window = { offset: (page - 1) * pageSize, limit: pageSize };
    const { books, total } = await service.list(filter, window);
    response.json({ items: books, page, pageSize, total });
  });

  routes.post('/', async (request, response) => {
    const book = await service.create(bookDetailsSchema.parse(request.body));
    response.status(201).location(`${request.baseUrl}/${book.id}`).json(book);
  });

  routes.get('/:id', async (request, response) => {
    response.json(await service.get(request.params.id));
  });

  return routes;
}
