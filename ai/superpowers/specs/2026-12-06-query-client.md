# Query client defaults

Spec for MY-456: what a failed query does before the screen shows its error. Mutations and what a
list shows after them do not change. Why: decision `2026-12-06-query-client-defaults.md`.

## Retries of a query

TanStack Query retries a failed query three times with pauses of 1, 2 and 4 s. The app now decides
by what failed:

| Failure                                                           | Retried            |
| ----------------------------------------------------------------- | ------------------ |
| the server answered `5xx`                                         | yes, at most twice |
| no answer at all (network down, request aborted)                  | yes, at most twice |
| the server answered `4xx` (`401` after the refresh, `403`, `404`) | never              |
| a `2xx` payload that fails its schema, any other thrown error     | never              |

A query that fails for good shows its error state after the last try: at once for a `4xx`, after
about 3 s for a `5xx` or a network error. `401` is not new: the axios instance refreshes the token
and repeats the request before the query sees an error. A mutation is never retried, as before.

What a visitor sees:

- `/w/<unknown-slug>` shows the not-found screen at once, not after a spinner of several seconds.
- The members and the invites of a workspace the user may not read (`403`) show their load error at
  once.
- The reset page (`/reset/<token>`) checks the link once for `404`; for `429` it shows "Could not
  check the link" with "Try again" at once, and for a `5xx` or a network error after the two
  automatic tries. This replaces the line of `2026-12-06-web-reset-page.md` that says the check is
  never retried by itself.
- An invite page (`/invite/<token>`) shows the invalid-link screen at once for an unknown token
  (`404`); a `5xx` or a network error of the link preview is tried again twice first, like the reset
  check.
- The session restore keeps answering "signed out" on any error: it catches its own error and
  returns `null`, so it never retries.

## Lists after a mutation

Unchanged for the user: after creating or revoking an invite, changing a role, removing a member,
leaving, transferring, creating or joining (accepting an invite) a workspace the affected list
refreshes. After renaming (a new slug) or deleting a workspace the cache of the old slug is dropped
first, so no request goes to the old address, and then the list of workspaces refreshes. The call
that awaits the mutation (`createWorkspace`, `updateWorkspace`, `deleteWorkspace`, `createInvite`)
resolves only after that refresh, as before.
