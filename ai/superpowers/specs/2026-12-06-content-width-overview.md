# Content width and workspace overview

Spec for MY-473: the content column and the blocks of the workspace overview.

## Behavior

- The content of every screen sits in a centered column up to 1080 px wide beside the sidebar; the
  account and the settings use a narrower one of 720 px. Below that width the column fills the area.
- The overview shows blocks in two columns from 768 px and one column below it.
- **Members:** the first five members in the order of the members screen (owner and managers first),
  the total as "N учасників" and the link "Усі учасники". Empty state when there is nobody.
- **Recent events:** the five newest records of the workspace log, worded as on the log screen, and
  the link "Весь журнал". Only for an owner and an admin; a member and a guest see no block and no
  request is made. Empty state "no events yet"; a failed load shows a retry.
- **Invites:** for an owner and an admin, the number of active links and a link to the members
  screen.
