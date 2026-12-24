# 2. A hand-written OpenAPI document, checked by tests

Date: 2026-12-23. Status: accepted.

## Context

An API description is only useful when it is true. There are two common ways to get one: generate it
from the code, or write it by hand. Generated documents stay in step but tend to describe the code
and need a library that shapes how routes are written. Hand-written ones read better and drift.

## Decision

Write `openapi.yaml` by hand and let tests catch drift. `test/http/openapi.test.ts`:

- checks that the document is valid OpenAPI 3.1;
- sends a real request for every operation and status in the document, and checks the status, content
  type and body against the schema;
- fails when the document lists an answer that no test triggers, or a test triggers one that is not
  listed;
- tries the smallest and largest value each request field allows, and the ones just outside, and
  compares the field names with the Zod schemas;
- posts the example from the document and expects the API to accept it.

## Consequences

- The routes stay plain Express.
- A new answer needs a line in the document and a line in the test.
- Request rules are written twice, in the document and in the Zod schemas. The tests fail when names,
  limits or defaults differ. They do not compare descriptions, such as what a valid ISBN is.
- Two answers are described once, in the introduction of the document, and are not covered by this
  comparison: the unexpected 500, and 405 for a method that a path does not support.
