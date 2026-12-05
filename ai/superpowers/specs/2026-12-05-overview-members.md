# Overview and members

Spec for MY-420: what a member sees and can do in the workspace screens. The role matrix is the one of
`2026-12-04-account-and-workspaces-design.md`, "Roles in this milestone"; the routes are those of
`2026-12-05-workspace-members.md`. The web app only hides what a role cannot do; the API still answers
`403`.

## Overview, `/w/<slug>`

- `h1` "Огляд". A workspace block: the name, and the role of the viewer.
- A "Учасники" block: every member with an avatar, the name, the email and the role as a label; the owner
  first, then admins, members and guests, in the order the API sends. A link "Усі учасники" leads to the
  members page. No management actions here, for any role.
- While the list loads there is a spinner; a failed request shows an alert and a retry button.

## Members, `/w/<slug>/members`

- `h1` "Учасники", the same list. Every role sees it, a guest included.
- A role menu and a "Видалити" button appear on a row only when the matrix lets the viewer touch that
  member; otherwise the row shows the role as text and no button. So:

| Viewer | Rows with a role menu and "Видалити"   | Roles in the menu    |
| ------ | -------------------------------------- | -------------------- |
| owner  | every admin, member and guest          | admin, member, guest |
| admin  | every member and guest; never an admin | member, guest        |
| member | none                                   | -                    |
| guest  | none                                   | -                    |

- The owner row never has actions, and nobody has actions on their own row.
- Choosing a role sends it at once and the list refreshes. "Видалити" opens a confirmation naming the
  member; confirming removes the member and refreshes the list; closing it changes nothing.
- A failed action shows an alert above the list and leaves the list as it was.
- "Вийти з простору" shows under the list for every role but owner. A confirmation follows; confirming
  leaves the workspace and opens `/`, which sends the person to another workspace or to the create
  screen. The owner has no such button: the API would answer `409` `OWNER_CANNOT_LEAVE`.

## Sidebar

- Order: "Огляд", the four modules marked "скоро", "Учасники", then "Налаштування" and "Журнал".
- "Учасники" is a link for every role. "Налаштування" and "Журнал" appear for owner and admin only, as
  text with the "скоро" badge like the modules, because their pages are later issues (MY-421, MY-437);
  member and guest do not see them.

## Not in this change

"Invite" (invite links are a later slice), the settings and log pages, transferring ownership, deleting
the workspace, real-time updates of the list.
