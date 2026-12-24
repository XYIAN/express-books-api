# Express Books API

[![CI](https://github.com/XYIAN/express-books-api/actions/workflows/ci.yml/badge.svg)](https://github.com/XYIAN/express-books-api/actions/workflows/ci.yml)

A small REST API for books, written in TypeScript with Express 5. You can list, read, add, replace and
delete books.

It is an example project, not a product. The feature list is short on purpose, so that the parts
around the features are easy to see: tests written first, input checks, one error format, an API
description checked by tests, and storage you can swap.

## Run it

You need Node 24 or newer.

```bash
npm ci
npm run dev
```

The API listens on <http://localhost:3000>. In another terminal:

```bash
curl -i localhost:3000/books \
  -H 'Content-Type: application/json' \
  -d '{"title":"Refactoring","author":"Martin Fowler","isbn":"978-0-13-475759-9","publishedYear":2018}'

curl 'localhost:3000/books?author=fowler&pageSize=5'
```

| Setting         | Default | Meaning                                                                                |
| --------------- | ------- | -------------------------------------------------------------------------------------- |
| `PORT`          | `3000`  | Port to listen on                                                                      |
| `DATABASE_PATH` | not set | SQLite file to keep books in. Without it, books live in memory and are lost on restart |

For a compiled build: `npm run build`, then `npm start`.

## Endpoints

| Request              | Does                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `GET /books`         | Lists books. Query: `page`, `pageSize` (up to 100), `author`, `publishedFrom`, `publishedTo` |
| `POST /books`        | Adds a book                                                                                  |
| `GET /books/{id}`    | Reads one book                                                                               |
| `PUT /books/{id}`    | Replaces every field of a book                                                               |
| `DELETE /books/{id}` | Deletes a book                                                                               |
| `GET /openapi.yaml`  | Returns the full description of the API                                                      |

Errors from the app always have the same shape ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)):

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is not valid.",
  "errors": [{ "path": "isbn", "message": "Must be a valid ISBN-13." }]
}
```

## Test it

```bash
npm test                # all tests
npm run test:coverage   # the same, and fails under 95% coverage
npm run check           # formatting, lint, types and coverage
```

There are three kinds of test:

- **Store contract.** One suite runs against both the in-memory and the SQLite store.
- **HTTP.** Requests go through the real Express app. Every answer listed in `openapi.yaml` is
  triggered and compared with its schema, and its request limits are tried from both sides.
- **Process.** The server is started, stopped and restarted, once as a real child process.

## Why it is built this way

- **Storage is an interface.** The rest of the code does not know which store it has.
  [Decision 1](docs/adr/0001-storage-behind-an-interface.md)
- **The API description is written by hand and tested.**
  [Decision 2](docs/adr/0002-openapi-checked-by-tests.md)
- **Parts are passed in, not looked up.** `src/server.ts` connects them with plain constructors.
  There is no dependency injection library.
- **Unknown input is refused.** A misspelled filter gets a 400, not an unfiltered list.
- **Few packages.** Express and Zod are the only runtime dependencies. SQLite comes with Node.

[docs/architecture.md](docs/architecture.md) has a diagram and the job of each file.

## What is left out

- **Sign-in, rate limits and CORS.** Anyone who can reach the API can change the books. Do not put it
  on the internet as it is.
- **Partial updates (`PATCH`).** `PUT` replaces the whole book.
- **Cursor paging.** Page numbers are simple, but a list that changes while you page through it can
  skip or repeat a book.
- **Schema migrations.** There is one table, created when the file is first opened.
- **Deployment.** There is no container image or hosting setup.

TypeScript stays on version 6 until typescript-eslint supports 7.

## Licence

[MIT](LICENSE)
