# REST with a generated OpenAPI document

Date: 2026-12-04 · Status: accepted

## Context

The API is a product of its own in this project: a full-stack portfolio piece and a part of the
system structure the thesis describes. It is called by the web app and, during every task's check,
by hand. The design spec fixes its style as the author's choice and names no alternative.

## Decision

- The API is REST over JSON under the prefix `/api/v1`.
- The OpenAPI document is generated from the zod schemas of the endpoints, never written by hand:
  Swagger UI at `/docs`, the document at `/openapi.json`.
- Every error is answered in one envelope, `{ error: { code, message, details } }`, with a stable
  `code` (`ai/rules/api.md`).

## Consequences

- An endpoint without declared input and response schemas is not done: it would be missing from the
  contract.
- The contract can be checked without the web app, and each task calls its endpoints by hand before
  it is handed over.
- Real-time events are a separate channel next to REST, not a replacement for it.
- A second API style (GraphQL, tRPC) is out of scope (`ai/rules/scope.md`): it would give one
  resource two contracts. Adding one needs the author's explicit ask and a new record.
