# MY-634: `DELETE /api/v1/account`

## Request

A login session (JWT); a personal access token is `401`, as on the password change. Body:
`{ "currentPassword": string }`, the rules of the password change. Limited like it: 5 requests per
15 minutes per address.

## Answers, in the order of the checks

| Status | Code                         | When                                      |
| ------ | ---------------------------- | ----------------------------------------- |
| 429    | `TOO_MANY_REQUESTS`          | over the limit                            |
| 401    | `UNAUTHORIZED`               | no or bad token, the user is already gone |
| 400    | `VALIDATION_FAILED`          | no body, `currentPassword` fails its rule |
| 400    | `VALIDATION_FAILED`          | wrong password: `details.currentPassword` |
| 409    | `CANNOT_DELETE_SERVER_ADMIN` | the email is in `ADMIN_EMAILS`            |
| 409    | `OWNS_WORKSPACES`            | owns workspaces with other members        |
| 204    | —                            | deleted; the refresh cookie is cleared    |

`OWNS_WORKSPACES` has `details: { workspaces: [{ slug, name }] }` (`ownedWorkspacesDetailsSchema`).
A refused request changes nothing.

## After a `204`

- The row of the user is deleted. Comments, history, time entries, links, attachments and audit
  events stay and answer `null` for the person; a task they created has `creatorId: null`.
- Workspaces where they were the only member are deleted like by `DELETE /workspaces/:slug`. Other
  workspaces lose the member like on leave (`member_left`, tasks unassigned, timer stopped).
- Login is `401` `INVALID_CREDENTIALS`, refresh is `401`, an access token issued before is `401`,
  open sockets are closed. The email can register again and gets a new, empty account.
- Audit: `account_deleted`, no details.
