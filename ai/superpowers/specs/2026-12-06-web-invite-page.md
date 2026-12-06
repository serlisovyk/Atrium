# Invite page

Spec for MY-425: the page `/invite/<token>`, where whoever holds an invite link joins a workspace. The
endpoints are in `2026-12-05-invite-accept.md`; the card and the shared invalid-link page follow
`2026-12-06-web-reset-page.md`. The link is made in the dialog of `2026-12-05-invite-dialog.md`.

## The route

`/invite/<token>` is open to everyone: a guest and a signed-in visitor see it, in the same centered
card as the login screen (no header, no sidebar, the language and theme menus in the corner). The token
stays in the address only; the page never shows it and sends it to no other host.

## States of the screen

The card always has the name Atrium and one `h1`. The page asks `GET /api/v1/invites/<token>` first.

| State      | When                                   | Shown                                                       |
| ---------- | -------------------------------------- | ----------------------------------------------------------- |
| Checking   | the session or the preview is loading  | the title and a spinner named "Checking the link"           |
| Invitation | the preview answered `200`             | the title, the workspace name, the role, the actions below  |
| Invalid    | the preview or the join answered `404` | the shared invalid-link page                                |
| Failed     | the preview failed any other way       | the title, an alert "Could not check the link", "Try again" |

An expired, a revoked, an exhausted and an unknown link are the same invalid-link page: it does not say
which case it is. "Try again" asks for the preview again; it is never retried by itself.

## The invitation

The title is "Invitation to a workspace", then the name of the workspace and "Your role: <role>" with the
role of the link in the language of the interface (`roles.*`).

- **Signed in:** one button "Join". While the request runs it is disabled with a spinner and a second
  click sends nothing. `200` opens `/w/<slug>` of the answer (the workspace list is refreshed first, so
  it is in the sidebar); the page is not kept in history.
- **Guest:** a text "Log in or register to join" and two links: "Register" (primary) and "Log in", to
  `/register` and `/login` with `redirect=/invite/<token>`. After a successful sign-up or login the app
  opens the link again, where the person is now signed in and presses "Join". A person who registers by
  the link lands in the workspace with the role of the link and never sees "Create a workspace".

## What the answer to Join does

| Answer                                  | Shown                                                |
| --------------------------------------- | ---------------------------------------------------- |
| `200` `{ workspaceSlug }`               | the workspace opens                                  |
| `404` `NOT_FOUND` (link died meanwhile) | the shared invalid-link page instead of the card     |
| `429`, network error, `5xx`, unparsable | an alert "Could not join. Try again", the card stays |

The alert has `role="alert"` and is cleared when the next click starts.

## Already a member

A signed-in visitor who is already a member of the workspace goes straight to it, without the card, when
the link can no longer be used (an exhausted one-use link they joined by, an expired one): the route asks
the preview, and on `404` asks accept once; `200` is the workspace, `404` is the invalid-link page. Opening
a link that is still active as a member shows the card; "Join" opens the workspace and changes nothing
(the API does not add a second membership or spend the link twice). A visitor who is not a member is never
joined without pressing the button.

## After signing in by the link

`/login` and `/register` accept `redirect` (an internal path; anything else is ignored and the home page
opens). The link between the two screens keeps the `redirect` of the page it is on. A visitor who is
already signed in and opens `/login` or `/register` is sent home, as before.

## Accessibility and layout

Every control is reachable and works from the keyboard (Tab order: "Join", or "Register" then "Log in").
The card works from 320 px wide, checked at 390 px, in both color schemes. The texts are in Ukrainian and
English.

## Not in this change

Choosing a different account on the card, leaving a workspace, an email invitation, and a preview that
knows who asks (the member of a still-active link sees the card).
