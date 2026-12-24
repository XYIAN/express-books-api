import { Router } from 'express';
import { bookDetailsSchema } from './book-schemas.ts';
import type { BookService } from './book-service.ts';

export function createBookRoutes(service: BookService): Router {
  const routes = Router();

  routes.post('/', async (request, response) => {
    const book = await service.create(bookDetailsSchema.parse(request.body));
    response.status(201).location(`${request.baseUrl}/${book.id}`).json(book);
  });

  routes.get('/:id', async (request, response) => {
    response.json(await service.get(request.params.id));
  });

  return routes;
}
