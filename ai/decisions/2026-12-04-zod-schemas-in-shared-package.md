# zod schemas in the shared package

Date: 2026-12-04 · Status: accepted

## Context

The same shape is checked several times: a form before it is sent, an endpoint when the request
arrives, the web app when the answer comes back. Each side could describe the shape with its own
tool.

## Decision

- The schemas of requests and responses are zod schemas in `packages/shared`, exported from its
  entry as `@atrium/shared`, together with the types inferred from them and the shared constants
  (`ERROR_CODE`).
- The API validates its input with them and feeds them to OpenAPI through `nestjs-zod`; the web app
  validates its forms and every answer of the API with the same schemas.
- Types come from the schemas (`z.infer`), not from hand-written interfaces.

## Consequences

- A change of the contract starts in `packages/shared` and breaks the typecheck of whichever side
  did not follow.
- `packages/shared` stays free of React, NestJS and Prisma, so both apps can import it
  (`ai/rules/architecture.md`).
- An answer of the API that does not match its schema is an error on the web side, not silently
  accepted data.
- Rejected: `class-validator` DTOs in the API with separate validation in the forms (two descriptions
  of one shape that drift apart). No second validation library (`ai/rules/scope.md`).
