# Icons of a workspace and a project in the web app

**Behavior change (web and one socket event).** A workspace and a project can be given a picture,
and it shows beside their names. Without one everything looks as before.

## The block «Іконка»

In the settings of a workspace and in «Загальне» of the settings of a project, for an owner or an
admin (nobody else reaches these pages; they see the icon beside the names). It works as the avatar
block of the account (spec `2026-12-22-my-556-web-uploader-avatar`): «Змінити» opens a drop zone for
pictures with progress, «Скасувати» and the errors; «Прибрати» is there only with a picture and asks
to confirm. Without a picture the block shows the building of a workspace or the key of a project.
An archived project shows its icon or key and offers nothing.

The avatar of the account is shown as large as these icons.

## Where an icon shows

| Place                            | With an icon                                                |
| -------------------------------- | ----------------------------------------------------------- |
| the button of the workspace menu | instead of the building                                     |
| an item of the workspace menu    | before the name                                             |
| a project in the sidebar         | before the key, in the indent; favourites too               |
| a favourite in the collapsed bar | instead of the key; the tooltip says key and name           |
| a project in the project list    | before the key                                              |
| the workspace on the overview    | before the name                                             |
| a project or workspace in search | instead of the icon of the row; the code of a project stays |

The picture is decorative: the accessible name of a link or an item does not change. A link that
fails leaves the initials, as for an avatar.

## Live update

`workspace:updated` goes to the room of the workspace after a rename, a change of the slug or a
change of the icon; nothing is sent when nothing changed. Payload: `originId` and `workspace` (`id`,
`name`, `slug`, `iconUrl`, `createdAt`), no `role`. A member with the workspace open gets the new
name and icon without a reload; after a new slug their page moves to the new address. A change of a
project arrives by `project:updated`, as before.

## Audit

A record of `workspace_renamed` or `project_renamed` with `details.icon` reads as a change of the
icon, «змінено» for `set` and «прибрано» for `removed`, not as a rename.
