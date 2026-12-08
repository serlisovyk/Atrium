# Skeletons instead of spinners in lists

Spec for MY-485: while a list loads, the screen shows grey placeholders of the shape of its rows, not a
spinner, so the layout does not jump when the data arrives.

## Skeleton

- A placeholder is grey and pulses; under `prefers-reduced-motion: reduce` it does not pulse.
- Three shapes: a line (one line of text), a circle (the size of an avatar) and a block (the height of a
  compact control). A line is as tall as the line of text it stands for.
- A placeholder is hidden from assistive technology. The group of placeholders is one `status` named with
  the loading label of the screen (the same labels as the spinner had) and marked `aria-busy`, so a screen
  reader hears the label once, not the placeholders.

## Where it shows

| Screen                              | Placeholder row                                    | Rows |
| ----------------------------------- | -------------------------------------------------- | ---- |
| Members (the list)                  | avatar, two lines (name, email), the role badge    | 5    |
| Invites of a workspace              | the role badge, three lines (expiry, uses, author) | 5    |
| Workspace log, accounts log (admin) | event icon, avatar, three lines                    | 5    |
| Accounts (admin)                    | avatar, three lines                                | 5    |
| Overview: members, recent events    | the rows of the list they show                     | 3    |
| Overview: invites                   | one line (the block holds one sentence)            | 1    |

- A row that has actions (the role menu, remove, revoke, ban) has no placeholder for them.
- The search field and the pager of a screen stay where they are while the list loads.
- The error, empty and loaded states are as before; the placeholders are gone as soon as the list is
  known.

## Stays a spinner

Where the content has no shape: the submit button, the link and invite checks (`invite`, password reset),
the profile section, the project list and the members of the transfer dialog.
