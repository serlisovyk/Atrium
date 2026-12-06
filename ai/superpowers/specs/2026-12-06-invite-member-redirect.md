# Invite preview for a member

Spec for MY-459. It changes `GET /api/v1/invites/:token` (`2026-12-05-invite-accept.md`) and the "Already
a member" part of `2026-12-06-web-invite-page.md`.

## The preview

The endpoint stays public. An access token in `Authorization: Bearer` is optional: a missing, malformed,
expired or otherwise invalid one is treated as no token, never as `401`.

| Caller                             | Link usable | Answer                                         |
| ---------------------------------- | ----------- | ---------------------------------------------- |
| Guest or invalid token             | yes         | `200` `{ workspaceName, role }`                |
| Guest or invalid token             | no          | `404`                                          |
| Signed in, not a member            | yes         | `200` `{ workspaceName, role }`, no slug       |
| Signed in, not a member            | no          | `404`                                          |
| Signed in, member of the workspace | yes or no   | `200` `{ workspaceName, role, workspaceSlug }` |

"Usable" means not revoked, not expired and not used up. A member of the workspace of the link gets the
slug whatever the state of the link; the slug is never sent to anyone else. An unknown token is `404`
for everyone.

## The page

A signed-in member who opens any link of their workspace lands in `/w/<slug>` without the card; the page
is not kept in history. Everyone else sees what the invite page spec says: the card for a usable link, the
invalid-link page for a dead one. For a member the page sends one request (the preview) and no join.

## Not in this change

Choosing a different account on the card, audit events of joining (MY-436).
