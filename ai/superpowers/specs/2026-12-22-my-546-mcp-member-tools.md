# MCP tools of members and invites

**Behavior change (new tools).** An AI client with a personal token can see who is in a workspace,
change a role, remove a member, and list, create and revoke invites. Endpoint, token and error
rules: the MCP endpoint spec (`2026-12-21-my-544-api-mcp-endpoint.md`).

## Tools

The result is the JSON of the REST answer as one text item, except `create-invite`. The user is the
owner of the token. A workspace is named by its `slug`, a member by `email`.

| Tool                 | Scope           | Input                                       | Result                  |
| -------------------- | --------------- | ------------------------------------------- | ----------------------- |
| `list-members`       | `members:read`  | `slug`                                      | `MembersResponse`       |
| `change-member-role` | `members:write` | `slug`, `email`, `role`                     | `MemberResponse`        |
| `remove-member`      | `members:write` | `slug`, `email`                             | empty                   |
| `list-invites`       | `members:read`  | `slug`, optional `page`, `pageSize`         | `InvitesResponse`       |
| `create-invite`      | `members:write` | `slug`, `role`, optional expiry and uses    | the invite and its link |
| `revoke-invite`      | `members:write` | `slug`, `id` of an invite, from the listing | empty                   |

- The two reading tools carry `readOnlyHint`; `create-invite` only adds (`destructiveHint: false`);
  the other three carry `destructiveHint: true`.
- A member is chosen by email only. The model finds it with `list-members` and asks the person when
  two members share a name; the tool descriptions say so.
- `create-invite` answers `{ invite, link }`: the link is the one the web app builds from the token
  of the REST answer, `<WEB_URL>/invite/<token>`. The token is not repeated beside it and is written
  to no log.

## Access and errors

As on the REST routes: any member lists the members and calls the two member writes, where the role
rules of the service decide; the three invite tools are for owners and admins. Each failure is a
tool error (`isError`) with the message of the service.

| Case                                                | Answer                          |
| --------------------------------------------------- | ------------------------------- |
| a slug of no workspace of the token owner           | `Workspace not found`           |
| an invite tool by a member or a guest               | `Your role does not allow this` |
| a role change or removal the actor's role disallows | `Your role does not allow this` |
| an email of no account, or of one outside           | `Member not found`              |
| `remove-member` with the email of the token owner   | leaving is not possible here    |
| an unknown, revoked, expired or used-up invite id   | `Invite not found`              |
| input that fails its schema, `owner` as a role too  | the validation message          |
| a token without the scope of the tool               | HTTP `403` `insufficient_scope` |

The owner can be neither demoted nor removed. No tool accepts an invite, leaves a workspace or hands
over its ownership.
