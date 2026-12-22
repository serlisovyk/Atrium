# The workspace search and help search parameter is `searchTerm`

**Behavior change (API contract and web address).** The text parameter of the workspace search and
of the help search is renamed from `q` to `searchTerm` (`ai/rules/style/files-and-names.md`: a name
is whole words, a query parameter too). It is the same rule as the audit logs got in MY-776.

## API

- `GET /api/v1/workspaces/:slug/search?searchTerm=` searches exactly as `q` did: trimmed, 2 to 100
  characters, with the same `limit`, access and response.
- An empty, blank, one-character or over-100-characters `searchTerm` is `400 VALIDATION_FAILED`, as
  before.
- `q` is no longer a parameter: an unknown query parameter is ignored by the schema, so `?q=login`
  alone is the `400` of a missing `searchTerm`. No alias is kept (the app is not released; the web
  ships in the same branch).

## Web

- The search palette sends `searchTerm` to the API.
- The help address keeps the text in `/help?searchTerm=` instead of `?q=`; an old `?q=` in a
  bookmark is ignored like any unknown parameter. The search field, its clear action and the results
  look and react as before.

## Not changed

Access, status codes, response shape and the error envelope.
