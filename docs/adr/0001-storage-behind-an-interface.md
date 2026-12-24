# 1. Storage behind an interface, with one shared test suite

Date: 2026-12-23. Status: accepted.

## Context

The API needs a store that works with no setup, and one that keeps data between restarts. The rest of
the code should not know which one it is using. Two stores that only look alike are a risk: a filter
that behaves differently in SQLite than in memory would make fast tests misleading.

## Decision

- `BookRepository` is a small interface. The service depends on it, and the routes depend on the
  service.
- There are two implementations: `InMemoryBookRepository` and `SqliteBookRepository`.
- Both run the same test suite, `test/books/book-repository-contract.ts`. A store is correct when it
  passes that suite.
- The interface is asynchronous although both stores are synchronous today, so a networked database
  can be added without changing its callers.
- SQLite comes from Node itself (`node:sqlite`), not from a package.

## Consequences

- HTTP tests can use the in-memory store and still say something about SQLite.
- Adding a store means writing one class and one line that runs the contract against it.
- The contract covers differences that are easy to miss. SQLite folds the case of ASCII letters only,
  so the SQLite store keeps a lower-cased copy of the author made by JavaScript. Searching for
  `émile` finds `Émile Zola` in both stores.
- ISBNs are unique in the store, not checked first in the service. In SQLite that is a `UNIQUE`
  constraint, so two requests at the same moment cannot both win.
- `node:sqlite` is a release candidate in Node 24 and 26, not yet marked stable. All use of it is in one file.
- `node:sqlite` blocks the event loop while a query runs. That is fine for a small local database
  and is the first reason to choose another store for heavy traffic.
