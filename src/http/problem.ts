import { STATUS_CODES } from 'node:http';
import type { Response } from 'express';

export interface FieldError {
  path: string;
  message: string;
}

/** An error body in the RFC 9457 "problem details" format. */
export interface Problem {
  type: 'about:blank';
  title: string;
  status: number;
  detail: string;
  errors?: FieldError[];
}

export function createProblem(status: number, detail: string): Problem {
  return { type: 'about:blank', title: STATUS_CODES[status] ?? 'Error', status, detail };
}

export function sendProblem(response: Response, problem: Problem): void {
  response.status(problem.status).type('application/problem+json').json(problem);
}
