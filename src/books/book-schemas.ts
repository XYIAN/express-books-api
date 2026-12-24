import { z } from 'zod';
import { normaliseIsbn13 } from './isbn.ts';

const nameSchema = z
  .string()
  .refine((value) => value.isWellFormed(), 'Must not contain broken characters.')
  .normalize('NFC')
  .trim()
  .min(1)
  .max(300);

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

const wholeNumberSchema = z.string().regex(/^\d+$/, 'Must be a whole number.').transform(Number);

export const listBooksQuerySchema = z
  .strictObject({
    page: wholeNumberSchema.pipe(z.number().min(1).max(1_000_000)).default(1),
    pageSize: wholeNumberSchema.pipe(z.number().min(1).max(100)).default(20),
    author: nameSchema.optional(),
    publishedFrom: wholeNumberSchema.pipe(yearSchema).optional(),
    publishedTo: wholeNumberSchema.pipe(yearSchema).optional(),
  })
  .refine(({ publishedFrom = 1, publishedTo = 9999 }) => publishedFrom <= publishedTo, {
    path: ['publishedTo'],
    error: 'Must not be before publishedFrom.',
  });
