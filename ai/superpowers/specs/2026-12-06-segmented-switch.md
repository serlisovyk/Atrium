# Segmented switch

Spec for MY-474: language and theme as switches in the account.

## Behavior

- The «Мова й тема» section of the account shows two groups: «Мова» with «Українська» and
  «English», «Тема» with «Системна», «Світла» and «Темна» (the order of the menu), each theme with
  its icon. The current language and theme are selected.
- Choosing an option applies it at once and saves it on the account, the same as the header menus;
  there is no save button. The menus in the header are unchanged and stay in step with the switches.
- A highlight under the selected option slides to the new one; with `prefers-reduced-motion` it
  jumps.
- Each group is a radio group with its name. Tab enters it at the selected option and the next Tab
  leaves it; the arrow keys move the selection (and the focus) to the neighbor and wrap at the ends.
  A screen reader announces the group, the option and which one is selected.
- A disabled switch ignores the mouse and the keys and looks disabled.
