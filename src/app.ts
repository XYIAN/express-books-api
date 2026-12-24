import express, { type Express } from 'express';
import { createBookRoutes } from './books/book-routes.ts';
import type { BookService } from './books/book-service.ts';
import { createErrorHandler, handleUnknownPath, type LogError } from './http/error-handler.ts';

export function createApp(bookService: BookService, logError: LogError = console.error): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/books', createBookRoutes(bookService));
  app.use(handleUnknownPath);
  app.use(createErrorHandler(logError));
  return app;
}
