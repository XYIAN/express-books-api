import { describe, expect, it } from 'vitest';
import { normaliseIsbn13 } from '../../src/books/isbn.ts';

describe('normaliseIsbn13', () => {
  it('returns the 13 digits of a valid ISBN', () => {
    expect(normaliseIsbn13('9780306406157')).toBe('9780306406157');
  });

  it('removes hyphens and spaces, so one book has one spelling', () => {
    expect(normaliseIsbn13('978-0-306-40615-7')).toBe('9780306406157');
    expect(normaliseIsbn13('978 0 306 40615 7')).toBe('9780306406157');
  });

  it('accepts the newer 979 prefix', () => {
    expect(normaliseIsbn13('9791032305690')).toBe('9791032305690');
  });

  it('accepts a check digit of zero', () => {
    expect(normaliseIsbn13('9780131101630')).toBe('9780131101630');
  });

  it.each([
    ['a wrong check digit', '9780306406158'],
    ['two swapped digits', '9783006406157'],
    ['too few digits', '978030640615'],
    ['too many digits', '97803064061577'],
    ['letters', '97803064O6157'],
    ['a prefix that is not 978 or 979', '1230306406155'],
    ['an empty string', ''],
  ])('rejects %s', (_reason, input) => {
    expect(normaliseIsbn13(input)).toBeUndefined();
  });
});
