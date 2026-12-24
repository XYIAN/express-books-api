import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { DuplicateIsbnError } from '../books/book-repository.ts';
import { BookNotFoundError } from '../books/book-service.ts';
import { createProblem, type Problem, sendProblem } from './problem.ts';

export type LogError = (error: unknown) => void;

export const handleUnknownPath: RequestHandler = ({ method, path }, response) => {
  sendProblem(response, createProblem(404, `There is nothing at ${method} ${path}.`));
};

export function createErrorHandler(logError: LogError): ErrorRequestHandler {
  // Express recognises an error handler by its four parameters, so the unused one must stay.
  return (error: unknown, _request, response, _next) => {
    const problem = toProblem(error);
    if (problem.status >= 500) logError(error);
    sendProblem(response, problem);
  };
}

function toProblem(error: unknown): Problem {
  if (error instanceof ZodError) return createValidationProblem(error);
  if (error instanceof BookNotFoundError) return createProblem(404, error.message);
  if (error instanceof DuplicateIsbnError) return createProblem(409, error.message);
  if (isClientError(error)) return createProblem(error.status, describeClientError(error));
  return createProblem(500, 'Something went wrong on the server.');
}

function createValidationProblem({ issues }: ZodError): Problem {
  const errors = issues.map(({ path, message }) => ({ path: path.join('.'), message }));
  return { ...createProblem(400, 'The request is not valid.'), errors };
}

function describeClientError(error: Error): string {
  return error instanceof SyntaxError ? 'The request body is not valid JSON.' : error.message;
}

/** Express and its body parser mark errors caused by the request with a 4xx status. */
function isClientError(error: unknown): error is Error & { status: number } {
  return (
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  );
}
