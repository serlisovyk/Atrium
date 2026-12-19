import type { Language } from '@atrium/shared'
import type { SampleContent } from './sample-project.types'

const EN: SampleContent = {
  name: 'Sample',
  description:
    'A ready board to look around: statuses, subtasks, labels, priorities and due dates. Delete the project when you are done.',
  labels: [
    { name: 'Guide', color: 'blue' },
    { name: 'Idea', color: 'purple' },
    { name: 'Important', color: 'red' },
  ],
  tasks: [
    {
      title: 'Start here: look around the board',
      description:
        'Every column is a **status**, every card is a **task**.\n\n- Click a card to open it.\n- Press `Esc` to close it.\n\nThe tasks of this project are here to try things on.',
      status: 'doing',
      priority: 'high',
      dueDay: 2,
      estimate: 30,
      labels: ['Guide'],
    },
    {
      title: 'Move a card to another column',
      description:
        'Drag this card to **In progress** or **Done**. The task keeps its place and its history.\n\nOpen the task afterwards and read its history.',
      status: 'todo',
      priority: 'medium',
      estimate: 15,
      labels: ['Guide'],
    },
    {
      title: 'Open a task and read its description',
      description:
        'The description supports **markdown**: lists, `code`, [links](https://example.com) and checklists.\n\n- [x] Open this task\n- [ ] Tick the next item\n- [ ] Edit this text',
      status: 'todo',
      priority: 'low',
      labels: ['Guide'],
    },
    {
      title: 'Plan a small release',
      description:
        'A task can have **subtasks**. The three below belong to this one.\n\nClose all of them and then close this one.',
      status: 'doing',
      priority: 'urgent',
      dueDay: 5,
      estimate: 240,
      labels: ['Important'],
    },
    {
      title: 'Write the release notes',
      description:
        'Try a **due date**, an **estimate** and an **assignee** on this task.',
      status: 'todo',
      priority: 'medium',
      dueDay: 4,
      estimate: 60,
      parent: 'Plan a small release',
    },
    {
      title: 'Check the build on a phone',
      description:
        'This task waits in **Review**. Move it to **Done** when it is checked.',
      status: 'review',
      priority: 'medium',
      estimate: 45,
      parent: 'Plan a small release',
    },
    {
      title: 'Ask the team to review',
      description:
        'Invite a colleague to the workspace and assign this task to them.',
      status: 'backlog',
      priority: 'low',
      parent: 'Plan a small release',
    },
    {
      title: 'Add a label to a task',
      description:
        'Labels group tasks by topic. Add `Idea` to this card and filter the board by it.',
      status: 'backlog',
      priority: 'none',
      labels: ['Idea'],
    },
    {
      title: 'Create your own project',
      description:
        'Make a project with its own key, or copy the statuses of this one. This sample can be deleted at any time.',
      status: 'done',
      priority: 'low',
      estimate: 15,
      labels: ['Guide'],
    },
    {
      title: 'Plan the work in a spreadsheet',
      description:
        'A task that was **canceled**: it is kept in the history, but leaves the board.',
      status: 'canceled',
      priority: 'none',
    },
  ],
}

const UK: SampleContent = {
  name: 'Приклад',
  description:
    'Готова дошка, щоб роззирнутися: статуси, підзадачі, мітки, пріоритети та терміни. Видаліть проєкт, коли набридне.',
  labels: [
    { name: 'Інструкція', color: 'blue' },
    { name: 'Ідея', color: 'purple' },
    { name: 'Важливо', color: 'red' },
  ],
  tasks: [
    {
      title: 'Почніть тут: роззирніться на дошці',
      description:
        'Кожна колонка — це **статус**, кожна картка — **задача**.\n\n- Клацніть картку, щоб відкрити її.\n- Натисніть `Esc`, щоб закрити.\n\nЗадачі цього проєкту створені, щоб на них пробувати.',
      status: 'doing',
      priority: 'high',
      dueDay: 2,
      estimate: 30,
      labels: ['Інструкція'],
    },
    {
      title: 'Перетягніть картку в іншу колонку',
      description:
        'Перетягніть цю картку в **В роботі** або **Готово**. Задача збереже місце та історію.\n\nПотім відкрийте задачу і прочитайте її історію.',
      status: 'todo',
      priority: 'medium',
      estimate: 15,
      labels: ['Інструкція'],
    },
    {
      title: 'Відкрийте задачу та прочитайте опис',
      description:
        'Опис підтримує **markdown**: списки, `код`, [посилання](https://example.com) і чекліст.\n\n- [x] Відкрити цю задачу\n- [ ] Поставити позначку тут\n- [ ] Змінити цей текст',
      status: 'todo',
      priority: 'low',
      labels: ['Інструкція'],
    },
    {
      title: 'Спланувати невеликий реліз',
      description:
        'У задачі можуть бути **підзадачі**. Три задачі нижче належать цій.\n\nЗакрийте всі три, а потім цю.',
      status: 'doing',
      priority: 'urgent',
      dueDay: 5,
      estimate: 240,
      labels: ['Важливо'],
    },
    {
      title: 'Написати нотатки до релізу',
      description:
        'Спробуйте **термін**, **оцінку** та **виконавця** на цій задачі.',
      status: 'todo',
      priority: 'medium',
      dueDay: 4,
      estimate: 60,
      parent: 'Спланувати невеликий реліз',
    },
    {
      title: 'Перевірити збірку на телефоні',
      description:
        'Ця задача чекає в **На перевірці**. Перенесіть її в **Готово**, коли перевірите.',
      status: 'review',
      priority: 'medium',
      estimate: 45,
      parent: 'Спланувати невеликий реліз',
    },
    {
      title: 'Попросити команду переглянути',
      description: 'Запросіть колегу в простір і призначте цю задачу йому.',
      status: 'backlog',
      priority: 'low',
      parent: 'Спланувати невеликий реліз',
    },
    {
      title: 'Додайте мітку до задачі',
      description:
        'Мітки групують задачі за темою. Додайте `Ідея` цій картці та відфільтруйте дошку за нею.',
      status: 'backlog',
      priority: 'none',
      labels: ['Ідея'],
    },
    {
      title: 'Створіть власний проєкт',
      description:
        'Створіть проєкт зі своїм ключем або скопіюйте статуси цього. Цей приклад можна видалити будь-коли.',
      status: 'done',
      priority: 'low',
      estimate: 15,
      labels: ['Інструкція'],
    },
    {
      title: 'Спланувати роботу в таблиці',
      description:
        'Задача, яку **скасовано**: вона лишається в історії, але зникає з дошки.',
      status: 'canceled',
      priority: 'none',
    },
  ],
}

export const SAMPLE_CONTENT: Readonly<Record<Language, SampleContent>> = {
  en: EN,
  uk: UK,
}
