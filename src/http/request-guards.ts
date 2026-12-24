import type { RequestHandler } from 'express';
import { createProblem, sendProblem } from './problem.ts';

export const requireJsonBody: RequestHandler = (request, response, next) => {
  if (request.is('json') === false) {
    sendProblem(response, createProblem(415, 'Send the body as application/json.'));
    return;
  }
  next();
};

/** Goes after the real handlers of a path, so it only sees methods they do not handle. */
export function allowOnly(methods: string): RequestHandler {
  return ({ method }, response) => {
    response.set('Allow', methods);
    if (method === 'OPTIONS') response.status(204).end();
    else sendProblem(response, createProblem(405, `This path does not support ${method}.`));
  };
}
