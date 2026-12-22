# Statuses hint in the create-project dialog

Spec for MY-655: the create-project dialog (`features/projects`).

## Behavior

- The field that picks where the new project takes its statuses and labels is called «Статуси й
  мітки» («Statuses and labels»). It is shown only while the workspace has a project (unchanged).
- Its default option is «Стандартні» («Default»); every project is «Як у проєкті Website (WEB)»
  («Same as project Website (WEB)»), an archived one with the «· в архіві» suffix as before.
- A hint under the field says what the new project will get, and it follows the choice:
  - «Стандартні»: the default statuses in order, in the interface language, then «без міток»
    (`Беклог, До виконання, В роботі, На перевірці, Готово, Скасовано. Без міток.`; English:
    `Backlog, To do, In progress, Review, Done, Canceled. No labels.`). The names come from
    `DEFAULT_STATUSES`.
  - A project: its statuses in board order and the number of its labels (`... Міток: 3.` /
    `Labels: 3.`).
  - While the project's statuses or labels load the hint says so; if either fails it says it could
    not be loaded. Neither blocks the form.
- The default and the project hints are the same text style as other hints, tied to the select with
  `aria-describedby`.
- What is sent does not change: the key of the chosen project as `copyStatusesFrom`, nothing for the
  default.
