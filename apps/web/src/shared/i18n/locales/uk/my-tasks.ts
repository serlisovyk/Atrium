export const myTasks = {
  title: 'Мої задачі',
  groups: {
    started: 'В роботі',
    unstarted: 'Не розпочаті',
    backlog: 'Беклог',
    closed: 'Нещодавно завершені',
  },
  empty: {
    title: 'У вас немає задач',
    description: 'Задачі, призначені вам, з’являться тут.',
    action: 'До проєктів',
  },
  view: {
    label: 'Вигляд задач',
  },
  board: {
    columns: {
      backlog: 'Беклог',
      unstarted: 'Не розпочато',
      started: 'В роботі',
      closed: 'Готово',
    },
    noStatus: 'У проєкті немає статусу для цієї колонки',
  },
} as const
