import { z } from 'zod';
import { normaliseIsbn13 } from './isbn.ts';

const nameSchema = z.string().trim().min(1).max(300);

const yearSchema = z.int().min(1).max(9999);

const isbnSchema = z.string().transform((value, context) => {
  const isbn = normaliseIsbn13(value);
  if (isbn !== undefined) return isbn;
  context.addIssue({ code: 'custom', message: 'Must be a valid ISBN-13.' });
  return z.NEVER;
});

export const bookDetailsSchema = z.strictObject({
  title: nameSchema,
  author: nameSchema,
  isbn: isbnSchema,
  publishedYear: yearSchema,
});
