import type { ErrorRequestHandler } from 'express';
import { DuplicateIsbnError } from '../books/book-repository.ts';
import { BookNotFoundError } from '../books/book-service.ts';
import { createProblem, type Problem, sendProblem } from './problem.ts';

export const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  const problem = toProblem(error);
  if (problem) sendProblem(response, problem);
  else next(error);
};

function toProblem(error: unknown): Problem | undefined {
  if (error instanceof BookNotFoundError) return createProblem(404, error.message);
  if (error instanceof DuplicateIsbnError) return createProblem(409, error.message);
  return undefined;
}
