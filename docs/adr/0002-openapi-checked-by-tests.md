# 2. A hand-written OpenAPI document, checked by tests

Date: 2026-12-23. Status: accepted.

## Context

An API description is only useful when it is true. There are two common ways to get one: generate it
from the code, or write it by hand. Generated documents stay in step but tend to describe the code
and need a library that shapes how routes are written. Hand-written ones read better and drift.

## Decision

Write `openapi.yaml` by hand and make drift fail the build. `test/http/openapi.test.ts`:

- checks that the document is valid OpenAPI 3.1;
- sends a real request for every operation and status in the document, and checks the status, content
  type and body against the schema;
- fails when the document lists an answer that no test triggers, or a test triggers one that is not
  listed;
- posts the example from the document and expects the API to accept it.

## Consequences

- The routes stay plain Express.
- A new answer needs a line in the document and a line in the test.
- **Request** rules are written twice, in the document and in the Zod schemas. The tests do not
  compare them beyond the example, so a changed limit must be updated in both places.
- The unexpected 500 answer is described in the introduction of the document, not on each operation.
