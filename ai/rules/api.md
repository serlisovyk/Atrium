# API Rules

The contract every endpoint keeps: validation, errors and responses. Why: decisions
`rest-and-openapi` and `zod-schemas-in-shared-package`. Layers: `ai/rules/architecture.md`. The API is
still planned (`ai/map.md`); an endpoint written before a part lands still follows these rules.

## Validation

- Every endpoint declares its input with zod schemas from `@atrium/shared`: `params`, `query` and
  `body`, whichever it reads. Nothing reaches a service unvalidated.
- A schema lives in `packages/shared`, in the folder of its topic, and is exported from the package
  entry. The web app validates its forms and the API's answers with the same schemas.
- The schemas reach NestJS and OpenAPI through `nestjs-zod`; no `class-validator` DTO and no second
  description of the same shape.
- A schema lists exactly the fields a client may send. An `id`, an owner and timestamps are never
  accepted from a client.
- Strings have a maximum length, numbers a range, lists a page limit; formats use zod's own (`email`,
  `uuid`, ISO dates) instead of hand-written regexes.
- Types come from the schemas (`z.infer`), never as a second hand-written interface.

## Responses

- Every endpoint declares a response schema per status code it answers, and a summary and a tag: the
  OpenAPI document is generated from them. Swagger UI is at `/docs`, the document at `/openapi.json`.
- The public API lives under `/api/v1`, the health check included; `/docs` and `/openapi.json` stay
  outside it.
- Status codes: `200` read or update, `201` create, `204` delete with no body, `400` a malformed body
  or input that fails its schema, `401` no or bad token, `404` a missing record or one of another
  user or workspace, `409` conflict, `503` a dependency the API needs is down.
- A response carries only public fields: never a password hash, a token hash or data of a workspace
  the caller does not belong to.
- Dates go out as ISO 8601 strings; JSON keys are camelCase.

## Errors

- Every error is answered in one envelope by the global error filter:

  ```json
  {
    "error": {
      "code": "VALIDATION_FAILED",
      "message": "Invalid request data",
      "details": { "email": "Invalid email" }
    }
  }
  ```

- `code` is `UPPER_SNAKE_CASE` and stable: the web app branches on it, never on `message`. `details`
  is optional and only for field-level information.
- The codes are the `ERROR_CODE` constant of `@atrium/shared`: `VALIDATION_FAILED`, `UNAUTHORIZED`,
  `NOT_FOUND`, `CONFLICT`, `SERVICE_UNAVAILABLE`, `INTERNAL`. A new code is added there first, with
  the error class that carries it.
- An operational error is an `AppError` class with its `code` and `status` (`NotFoundError`,
  `ServiceUnavailableError`, …). A service throws it; a controller never builds an error response.
- The filter maps NestJS's own errors into the envelope, so an unknown route or a malformed body
  looks the same as any other error.
- Anything else is answered as `500` `INTERNAL` with a fixed message: no stack and no original
  message reach the client.
