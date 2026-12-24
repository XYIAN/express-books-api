import { STATUS_CODES } from 'node:http';
import express, { type ErrorRequestHandler, type Express } from 'express';
import { DuplicateIsbnError } from './books/book-repository.ts';
import { createBookRoutes } from './books/book-routes.ts';
import { BookNotFoundError, type BookService } from './books/book-service.ts';

export function createApp(bookService: BookService): Express {
  const app = express();
  app.use(express.json());
  app.use('/books', createBookRoutes(bookService));
  app.use(handleError);
  return app;
}

const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  const status =
    error instanceof BookNotFoundError ? 404 : error instanceof DuplicateIsbnError ? 409 : 500;
  if (status === 500) {
    next(error);
    return;
  }
  response
    .status(status)
    .type('application/problem+json')
    .json({
      type: 'about:blank',
      title: STATUS_CODES[status],
      status,
      detail: (error as Error).message,
    });
};
