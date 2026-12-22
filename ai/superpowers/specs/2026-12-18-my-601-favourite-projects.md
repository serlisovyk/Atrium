# Favourite projects in the sidebar

Spec for MY-601: the projects a person marked with a star (MY-600, API of MY-599) stand first in the
sidebar, in their own group. It adds no endpoint: it reads `isSaved` of the projects list and the
saved list as they are.

## The group «Обране»

- It is under the «Проєкти» link, above the other project rows. It has a label «Обране» (`h`-less
  text, the list under it is named by it) and a row per favourite project: the key as a badge and
  the name, a link to the project, as the other rows.
- A favourite is a **non-archived** project of **the current workspace** with `isSaved`. A saved
  project of another workspace never appears: the list is read per workspace. An archived favourite
  is not shown (as no archived project is).
- A favourite is **not duplicated**: it is in the group and not in the general rows below it.
- The group is **always expanded**: folding «Проєкти» (the chevron) hides the general rows only, and
  the group does not count toward the «first seven» of the general rows. The «Показати всі (N)» link
  shows when the general rows exceed seven; `N` is every non-archived project of the workspace, as
  before.
- The group is absent when there is no favourite: no label, no empty row.
- Order: the order of saving, the earliest saved first, so a new favourite joins at the end and the
  rows do not jump. The order comes from the saved list; a favourite the saved list does not hold
  yet (just starred) goes last; if the saved list fails to load the order is that of the projects
  list.
- The open project is marked as the current item in the group as in the general rows.

## The star

- Each project row (general and favourite) has a star button after the link, the `SaveButton` of
  MY-600: `aria-pressed`, the name «Зберегти: <name>» or «Прибрати зі збереженого: <name>», filled
  when saved.
- With a mouse it shows on hover of the row and on keyboard focus (`:focus-within`); it is reachable
  by `Tab` always. On a touch screen (no hover) it shows always, at the end of the row: there is no
  project menu in the sidebar, so the row itself carries it.
- A press flips it at once through the mutation of MY-600 (`PUT` or `DELETE` of
  `/saved/projects/:id`) and **moves the row**: a starred project goes to the group, an unstarred
  one back to the general rows, at once, before the answer. A failure rolls it back and shows the
  toast of MY-600.
- After a success the projects list and the saved list refresh, so a reload keeps the group.
- The star of the project page header and the star of the sidebar agree: both write the same caches.

## The collapsed sidebar

- When collapsed, the sidebar shows the «Проєкти» icon and **under it the favourites first**: a
  compact link per favourite with the key as its text, the name in a tooltip (on hover and keyboard
  focus) and in the accessible name («WEB Website»). No star, no label. With no favourite it is as
  before: only the «Проєкти» icon. The general rows are not shown, as before.
- The fold of «Проєкти» does not affect the collapsed favourites.

## Texts

`uk`: «Обране» (the group). `en`: «Favourites». The star texts are those of MY-600.

## Not in this task

A drag order of the favourites, a star on the «Проєкти» page, a menu with more actions per project
row, a «Збережене» entry in the sidebar, favourites from other workspaces, favourite tasks in the
sidebar.
