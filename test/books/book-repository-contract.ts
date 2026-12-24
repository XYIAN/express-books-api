import { beforeEach, describe, expect, it } from 'vitest';
import { type BookRepository, DuplicateIsbnError } from '../../src/books/book-repository.ts';
import { cleanCode, germinal, refactoring } from './book-fixtures.ts';

const firstTen = { offset: 0, limit: 10 };

/** Every store must pass this suite, which is what makes them interchangeable. */
export function describeBookRepositoryContract(
  storeName: string,
  createRepository: () => BookRepository,
): void {
  describe(`${storeName} (book repository contract)`, () => {
    let repository: BookRepository;

    beforeEach(() => {
      repository = createRepository();
    });

    async function addAll(): Promise<void> {
      await repository.add(refactoring);
      await repository.add(cleanCode);
      await repository.add(germinal);
    }

    describe('findById', () => {
      it('returns a stored book', async () => {
        await addAll();
        expect(await repository.findById(cleanCode.id)).toEqual(cleanCode);
      });

      it('returns undefined for an unknown id', async () => {
        expect(await repository.findById('missing')).toBeUndefined();
      });

      it('returns a copy, so changing the result does not change the store', async () => {
        await repository.add(cleanCode);
        const found = await repository.findById(cleanCode.id);
        Object.assign(found ?? {}, { title: 'Changed' });
        expect(await repository.findById(cleanCode.id)).toEqual(cleanCode);
      });
    });

    describe('add', () => {
      it('refuses a second book with the same ISBN and keeps the first', async () => {
        await repository.add(cleanCode);
        await expect(repository.add({ ...refactoring, isbn: cleanCode.isbn })).rejects.toThrow(
          DuplicateIsbnError,
        );
        expect((await repository.list({}, firstTen)).books).toEqual([cleanCode]);
      });
    });

    describe('list', () => {
      beforeEach(addAll);

      it('returns books in the order they were added', async () => {
        expect(await repository.list({}, firstTen)).toEqual({
          books: [refactoring, cleanCode, germinal],
          total: 3,
        });
      });

      it('returns one window of books but counts every match', async () => {
        expect(await repository.list({}, { offset: 1, limit: 1 })).toEqual({
          books: [cleanCode],
          total: 3,
        });
      });

      it('returns no books past the end', async () => {
        expect(await repository.list({}, { offset: 3, limit: 10 })).toEqual({
          books: [],
          total: 3,
        });
      });

      it('matches part of the author name in any letter case', async () => {
        expect((await repository.list({ author: 'MARTIN' }, firstTen)).books).toEqual([
          refactoring,
          cleanCode,
        ]);
      });

      it('ignores letter case beyond ASCII', async () => {
        expect((await repository.list({ author: 'émile' }, firstTen)).books).toEqual([germinal]);
      });

      it.each(['%', '_'])('treats %s as text, not as a wildcard', async (author) => {
        expect((await repository.list({ author }, firstTen)).total).toBe(0);
      });

      it('includes both ends of the year range', async () => {
        const range = { publishedFrom: 1885, publishedTo: 2008 };
        expect((await repository.list(range, firstTen)).books).toEqual([cleanCode, germinal]);
      });

      it('combines filters', async () => {
        const filter = { author: 'martin', publishedFrom: 2010 };
        expect(await repository.list(filter, firstTen)).toEqual({
          books: [refactoring],
          total: 1,
        });
      });
    });

    describe('replace', () => {
      beforeEach(addAll);

      it('overwrites the book and keeps its place in the list', async () => {
        const secondEdition = { ...refactoring, title: 'Refactoring, 2nd edition' };
        expect(await repository.replace(secondEdition)).toBe(true);
        expect((await repository.list({}, firstTen)).books).toEqual([
          secondEdition,
          cleanCode,
          germinal,
        ]);
      });

      it('lets a book keep its own ISBN but not take one from another book', async () => {
        expect(await repository.replace(cleanCode)).toBe(true);
        await expect(repository.replace({ ...cleanCode, isbn: refactoring.isbn })).rejects.toThrow(
          DuplicateIsbnError,
        );
        expect(await repository.findById(cleanCode.id)).toEqual(cleanCode);
      });

      it('finds a book by its new author, not its old one', async () => {
        await repository.replace({ ...cleanCode, author: 'Uncle Bob' });
        expect((await repository.list({ author: 'bob' }, firstTen)).total).toBe(1);
        expect((await repository.list({ author: 'robert' }, firstTen)).total).toBe(0);
      });

      it('returns false and stores nothing for an unknown id', async () => {
        const unknown = { ...cleanCode, id: 'missing', isbn: '9780201616224' };
        expect(await repository.replace(unknown)).toBe(false);
        expect(await repository.findById('missing')).toBeUndefined();
      });
    });

    describe('remove', () => {
      beforeEach(addAll);

      it('deletes the book and frees its ISBN', async () => {
        expect(await repository.remove(cleanCode.id)).toBe(true);
        expect(await repository.findById(cleanCode.id)).toBeUndefined();
        await repository.add({ ...cleanCode, id: 'new-id' });
        expect((await repository.list({}, firstTen)).total).toBe(3);
      });

      it('returns false for an unknown id', async () => {
        expect(await repository.remove('missing')).toBe(false);
      });
    });
  });
}
