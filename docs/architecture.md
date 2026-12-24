# Architecture

One request passes through four small layers. Each knows only the one below it.

```mermaid
flowchart LR
    client([Client]) --> routes

    subgraph HTTP
        routes["book-routes<br/>HTTP in and out"]
        schemas["book-schemas<br/>input rules"]
        errors["error-handler<br/>errors to problem documents"]
    end

    routes --> schemas
    routes --> service["BookService<br/>ids and missing books"]
    service --> repository{{"BookRepository<br/>interface"}}
    memory["InMemoryBookRepository"] -. implements .-> repository
    sqlite["SqliteBookRepository"] -. implements .-> repository
    routes -. "any error" .-> errors
```

| File            | Job                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------ |
| `src/main.ts`   | Reads the settings, starts the server, stops it on SIGINT or SIGTERM                       |
| `src/config.ts` | Turns environment variables into checked settings                                          |
| `src/server.ts` | The only place that chooses a store and connects the parts                                 |
| `src/app.ts`    | Builds the Express app from what it is given                                               |
| `src/books/`    | Everything about books: rules, service, stores, routes                                     |
| `src/http/`     | The error format, the mapping from errors to statuses, and checks on method and media type |

## Errors

Code that finds a problem throws an error that says what happened: `BookNotFoundError`,
`DuplicateIsbnError`, or a `ZodError` from the input rules. Only `error-handler.ts` knows which HTTP
status each one becomes. Express 5 passes rejected promises to the error handler, so routes need no
`try` blocks.

| Status | When                                                                 | Extra field                                                 |
| ------ | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| 400    | The body, query or path is not valid                                 | `errors`, one entry per bad field, when a field is at fault |
| 404    | No such book or path                                                 |                                                             |
| 405    | The path exists but not for this method. `Allow` lists the methods   |                                                             |
| 409    | Another book has the ISBN                                            |                                                             |
| 413    | The body is over 100 kB                                              |                                                             |
| 415    | The body is not sent as UTF-8 JSON                                   |                                                             |
| 500    | Anything unexpected. The error is logged and its message is not sent |                                                             |

All of them use the [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem format.
