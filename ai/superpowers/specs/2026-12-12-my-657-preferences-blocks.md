# Language and theme as separate blocks

Spec for MY-657: the «Мова й тема» section of the account (`2026-12-06-segmented-switch.md` has the
switches). Web only, no API or shared change.

## Behavior

- The section keeps its heading «Мова й тема». Under it are two blocks, «Мова» and «Тема»; each has
  a visible caption above its switch. The caption is the name of the block: a screen reader
  announces a group «Мова» (and «Тема») that holds the switch.
- The blocks are separated by space, with no line, as the other account sections are. When both fit,
  they stand in a row, otherwise (390 px) one under the other; a switch never breaks across lines.
- The line «Вибір зберігається в акаунті й діє на всіх пристроях.» stays once, under both blocks.
- Choosing a language or a theme works as before: applied at once, saved on the account, the header
  menus in step.
