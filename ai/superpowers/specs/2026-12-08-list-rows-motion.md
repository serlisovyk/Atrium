# List rows motion

Spec for MY-484: the rows of four lists slide in when the screen opens, and a row that appears later
is highlighted. The choices are in the plan (`2026-12-08-list-rows-motion.md`).

## Lists

The member list of the members page, the invites of a workspace, the workspace log and the accounts
log (admin), the accounts list (admin). The overview blocks and the guests of a project do not
change.

## Opening the screen

- When the real rows replace the skeleton (or are already cached), the first 8 rows fade in and
  slide up a little, one after another, about 40 ms apart. Rows after the eighth come in together
  with the eighth.
- Opening the screen is the only time the rows slide in: changing the page of the log or of the
  accounts, or the search term of the accounts, shows the new rows at once. Going back to the first
  page does not bring the slide back.

## A new row

- A row whose id was not in the list when the screen opened (a member joined, an invite was created,
  a new event or account arrived through an action or a background refresh) is marked new and its
  background starts tinted and fades out over about 1.6 s.
- The rows that were there when the screen opened are never marked. Leaving the screen and coming
  back starts again from the list as it is then.
- On another page or another search result the rows that appear are not new: the list of that page
  is the new starting point, until a row not on it arrives.

## Reduced motion

With the system setting «reduce motion» there is no slide and no highlight: the rows appear at once
and a new row is not tinted.

## What does not change

Texts, sizes, order, focus and keyboard behavior, the skeleton and the empty and error states.
