const ISBN_13 = /^97[89]\d{10}$/;

export function normaliseIsbn13(input: string): string | undefined {
  const digits = input.replace(/[\s-]/g, '');
  return ISBN_13.test(digits) && hasValidCheckDigit(digits) ? digits : undefined;
}

function hasValidCheckDigit(isbn: string): boolean {
  const weightedSum = Array.from(isbn, Number).reduce(
    (sum, digit, index) => sum + digit * (index % 2 === 0 ? 1 : 3),
    0,
  );
  return weightedSum % 10 === 0;
}
