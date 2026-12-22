# Labels in the web app

Spec for MY-520: the label chip, the labels of a project on its settings page, the labels on a board
card and the wording of the copy field of the create project dialog. The API is in
`2026-12-09-labels.md`. Choosing the labels of a task is a later issue (MY-611) and is not built
here. The web app only hides what a role cannot do; the API still answers `403`.

## The chip

A small pill: a coloured dot (the palette of the statuses, the same eight tokens) and the name in
the base text colour on the neutral sunken surface. No tinted background and no coloured text, so
the text reads at 4.5:1 in both schemes whatever the colour; the dot is decoration and the name
carries the meaning. A long name is cut with an ellipsis and the chip never grows wider than its
container.

## Who opens the project settings

The page now opens for an `owner`, an `admin` and a `member`; a guest gets the not-found screen, as
a member did before. The gear in the project header shows for the same three roles.

- An owner and an admin see every section, in this order: «Загальне», «Статуси», «Мітки», «Гості»,
  «Архів і видалення».
- A member sees one `h1` and only «Мітки».

## The section «Мітки»

An `h2` «Мітки», a button «Додати мітку» above the list.

- A row: the chip and two icon buttons «Змінити мітку {{name}}» and «Видалити мітку {{name}}». The
  list is in the order the API gives (by name).
- Loading shows placeholder rows; a failed load is the `LoadError` with a retry; no labels is the
  line «Міток ще немає».
- An archived project lists the labels without buttons and with the note «Проєкт в архіві: відновіть
  його, щоб змінити мітки».
- «Додати мітку» opens «Нова мітка», «Змінити» opens «Змінити мітку» with the current values.
  Fields: «Назва» and «Колір» (the eight colours of the statuses, gray by default). The name is
  trimmed, 1 to 30 characters; an invalid value is shown at its field and nothing is sent. The
  dialog closes after a success and the list shows the change.
- A name taken in the project (`NAME_TAKEN`, case-insensitive) is shown at the name field: «Ця назва
  вже зайнята». Any other failure is the form alert.
- «Видалити» opens a confirmation «Видалити мітку?»: «Мітку «{{name}}» буде видалено і знято з усіх
  задач.». Confirming sends the delete; a failure is a general alert above the list. Closing changes
  nothing.
- A label created, renamed, recoloured or deleted in another tab of the project changes the list and
  the cards without a reload.

## The board card

Under the title, after the key row: up to two chips of the labels of the task, in the order of the
task's `labelIds`, then «+N» when the task has more. A card with no label shows nothing. When some
labels do not fit, the names of all of them are in a tooltip on hover of the line (with one or two
labels there is none), and the names that did not fit are in a visually hidden text for assistive
technology. An id with no label in the loaded list (a label deleted a moment ago) is skipped. While
the label list loads, or fails, the cards show no chips.

## Create project: copy

The select of the create dialog is named «Скопіювати статуси та мітки з проєкту» («Copy the statuses
and labels from a project»); it sends the same `copyStatusesFrom`. There is no checkbox of its own.
