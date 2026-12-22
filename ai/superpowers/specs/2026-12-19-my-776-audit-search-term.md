# The audit text filter is `searchTerm`

**Behavior change (API contract and web address).** The text filter of both audit logs is renamed
from `q` to `searchTerm` (`ai/rules/style/files-and-names.md`: a name is whole words, a query
parameter too).

## API

- `GET /api/v1/admin/audit?searchTerm=` and `GET /api/v1/workspaces/:slug/audit?searchTerm=` filter
  exactly as `q` did: trimmed, 1 to 100 characters, a part of the name or the email of the actor or
  the target, or of the details, in any letter case; combined with `type`, `actorId`, `from`, `to`,
  `page` and `pageSize`.
- An empty, blank or over-100-characters `searchTerm` is `400 VALIDATION_FAILED`, as before.
- `q` is no longer a parameter: an unknown query parameter is ignored by the schema, so `?q=ban`
  lists all events. No alias is kept (the app is not released; the web ships in the same branch).
- Access, status codes, response shape and the error envelope do not change. The OpenAPI text of
  both endpoints names `searchTerm`.

## Web

- The server-admin audit log and the workspace audit log send `searchTerm` to the API.
- The address of both log screens keeps the text in `?searchTerm=` instead of `?q=`; an old `?q=` in
  a bookmark is ignored like any unknown parameter. The search field, the clear action and the empty
  states look and react as before.

## Not changed

The workspace search (`/workspaces/:slug/search?q=`) and the help search (`/help?q=`) keep `q`:
other issues' contracts.
