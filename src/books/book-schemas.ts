import { z } from 'zod';
import { normaliseIsbn13 } from './isbn.ts';

export const bookDetailsSchema = z.object({
  title: z.string(),
  author: z.string(),
  isbn: z.string().transform((value) => normaliseIsbn13(value) ?? value),
  publishedYear: z.number(),
});
