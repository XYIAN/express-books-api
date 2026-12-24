import { join } from 'node:path';
import express, { type Express } from 'express';
import { createBookRoutes } from './books/book-routes.ts';
import type { BookService } from './books/book-service.ts';
import { createErrorHandler, handleUnknownPath, type LogError } from './http/error-handler.ts';

const PROJECT_ROOT = join(import.meta.dirname, '..');

export function createApp(bookService: BookService, logError: LogError = console.error): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.get('/openapi.yaml', (_request, response) => {
    response.type('application/yaml').sendFile('openapi.yaml', { root: PROJECT_ROOT });
  });
  app.use('/books', createBookRoutes(bookService));
  app.use(handleUnknownPath);
  app.use(createErrorHandler(logError));
  return app;
}
