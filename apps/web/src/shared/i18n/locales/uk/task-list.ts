export const taskList = {
  label: 'Список задач',
  tasks: 'Задачі проєкту',
  found: 'Знайдено задач: {{total}}',
  subtaskOf: 'Підзадача {{key}}',
  overdue: 'прострочено',
  points: 'Поінти:',
  columns: {
    key: 'Ключ',
  },
  filters: {
    me: 'Я',
    deadline: {
      overdue: 'Прострочені',
      thisWeek: 'На цьому тижні',
      none: 'Без дедлайну',
    },
    sprint: {
      none: 'Беклог',
      active: 'Активний спринт',
    },
  },
  sort: {
    field: 'Сортування',
    direction: 'Напрямок',
    default: 'За замовчуванням',
    asc: 'За зростанням',
    desc: 'За спаданням',
  },
  empty: {
    title: 'У проєкті ще немає задач',
  },
  view: {
    label: 'Вигляд проєкту',
    board: 'Дошка',
    list: 'Список',
    backlog: 'Беклог',
    time: 'Час',
  },
} as const
