import express, { type Express } from 'express';
import { createBookRoutes } from './books/book-routes.ts';
import type { BookService } from './books/book-service.ts';
import { handleError } from './http/error-handler.ts';

export function createApp(bookService: BookService): Express {
  const app = express();
  app.use(express.json());
  app.use('/books', createBookRoutes(bookService));
  app.use(handleError);
  return app;
}
