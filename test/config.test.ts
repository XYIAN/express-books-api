import { describe, expect, it } from 'vitest';
import { readConfig } from '../src/config.ts';

describe('readConfig', () => {
  it('uses port 3000 and no database file by default', () => {
    expect(readConfig({})).toEqual({ port: 3000, databasePath: undefined });
  });

  it('reads the port and the database path', () => {
    expect(readConfig({ PORT: '8080', DATABASE_PATH: 'books.sqlite' })).toEqual({
      port: 8080,
      databasePath: 'books.sqlite',
    });
  });

  it.each(['', 'http', '-1', '65536', '80.5'])('refuses PORT=%j and names it', (port) => {
    expect(() => readConfig({ PORT: port })).toThrow(/PORT/);
  });

  it('refuses an empty DATABASE_PATH instead of silently storing nothing', () => {
    expect(() => readConfig({ DATABASE_PATH: '' })).toThrow(/DATABASE_PATH/);
  });
});
