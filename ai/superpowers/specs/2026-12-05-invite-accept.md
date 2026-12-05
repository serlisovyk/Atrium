# Invite links: preview and join

Spec for MY-423: `GET /api/v1/invites/:token` and `POST /api/v1/invites/:token/accept`. Builds on
`2026-12-05-invite-links.md` (the links and their tokens) and on the "Invite links" section of
`2026-12-04-account-and-workspaces-design.md`.

## The token

The `:token` is the one `POST .../invites` answered once; the API finds the link by its SHA-256 hash. The
parameter is a string of 1 to 128 characters: anything longer is `400` `VALIDATION_FAILED` before any lookup
(a real token is 43 characters), so the length of the string tells a caller nothing about a link.

## One answer for every invalid link

A link is valid while it is active: not revoked, not expired and not used up (`usedCount` below `maxUses`,
or `maxUses` null). An unknown token, a revoked, an expired and a used-up link all get the same answer on
both routes: `404` `NOT_FOUND` with the message `Invite link is not valid`, and no field of the workspace.
The status, the code, the message and the body are identical, so a caller cannot tell the four apart.

## `GET /api/v1/invites/:token`

Public (no token needed): the page `/invite/<token>` shows it before a person signs in.

`200` `{ "workspaceName", "role" }`: the name of the workspace and the role the link gives. Never the slug,
the id, the members or the creator. `404` as above, `400` for a bad token parameter, `429` over the limit.

## `POST /api/v1/invites/:token/accept`

For a signed-in user (`401` `UNAUTHORIZED` without a valid access token, before the link is looked at).

- A person who is not a member joins with the role of the link, and the link's `usedCount` grows by one:
  `200` `{ "workspaceSlug" }`.
- A person who is already a member gets `200` `{ "workspaceSlug" }` and nothing changes: `usedCount` stays and
  the role stays, whatever the role of the link (an owner who opens a guest link is still the owner). This holds
  even when the link is used up, expired or revoked, as long as it names that workspace: a person who just
  joined by a one-use link and opens it again lands in the workspace. A member learns only the slug of a
  workspace they already belong to.
- Any other person with an invalid link gets the `404` above.
- A banned user has no valid token, so the route is closed to them as every other.

### Concurrency

The link is checked and spent inside one database transaction: the membership is inserted (skipping a
duplicate), then `usedCount` is incremented by an update that repeats the "active" condition in its `where`.
When that update changes no row the transaction is rolled back and the answer is the `404` above. Two people
who accept a one-use link at the same moment: exactly one joins, the other gets `404` and no membership. The
same person accepting twice at once joins once and spends one use.

## Rate limits

Per client address, in memory (`ai/rules/api.md`): the preview 30 per minute, the accept 10 per minute. Over
the limit: `429` `TOO_MANY_REQUESTS` with `Retry-After`.

## Not in this change

The web page `/invite/<token>`, a new person registering first (the web app does that, then calls accept),
the audit log.
