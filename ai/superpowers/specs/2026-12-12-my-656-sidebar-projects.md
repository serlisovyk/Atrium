# Projects in the sidebar: fold and first seven

Spec for MY-656: the «Проєкти» section of the sidebar for a workspace with many projects.

## Today

Every active project is a row under «Проєкти», so twenty projects push the other items out of view.

## Behavior

- **Fold.** Next to the «Проєкти» link sits a button with an arrow (`aria-expanded`, named «Згорнути
  проєкти» or «Розгорнути проєкти»). It hides or shows the project rows. The link itself still opens
  the list of projects. The state is remembered in the browser with the collapsed state of the
  sidebar, and survives a reload.
- **First seven.** Expanded, the section shows the first seven active projects, in the order of the
  list. With more than seven, a link «Показати всі (N)» (N is the number of active projects) follows
  the rows and opens the projects page of the workspace. With seven or fewer, there is no link.
- **The open project.** If the open project is beyond the seventh, it is shown as an eighth row
  after the first seven (before the link); the first seven do not change. It is the current item, as
  today.
- **Folded section.** Neither the rows, nor the «Показати всі» link, nor the open project are shown;
  the «Проєкти» link stays. A load error of the list is still shown.
- **Collapsed sidebar (icons only), and below the desktop width.** The icon-only sidebar behaves as
  before: no project rows and no fold button. The mobile panel is the expanded sidebar, so it has
  the button and the same rules.
- **Old stored value.** A value saved before this change (without the new field) still loads: the
  sidebar state is kept and the section is expanded. A stored field that is not a boolean is treated
  as expanded.
- **Keyboard.** The button is reached by Tab right after the «Проєкти» link and works with Enter and
  Space.

## Texts

`uk`: «Згорнути проєкти», «Розгорнути проєкти», «Показати всі ({{count}})». `en`: «Collapse
projects», «Expand projects», «Show all ({{count}})».

## Not in this change

Favorite projects at the top of the sidebar (MY-601), a different number than seven, archived
projects.
