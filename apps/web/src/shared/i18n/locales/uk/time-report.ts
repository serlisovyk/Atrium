export const timeReport = {
  label: 'Звіт про час',
  loading: 'Завантаження звіту про час',
  loadError: 'Не вдалося завантажити звіт про час',
  filters: {
    sprint: 'Спринт',
    noSprint: 'Без спринту (період)',
    activeSprint: '{{name}} · активний',
    completedSprint: '{{name}} · завершений',
    from: 'З',
    to: 'По',
  },
  people: {
    title: 'Час по людях',
    person: 'Учасник',
    spent: 'Витрачено',
    tasks: 'Задач',
    team: 'Команда',
    removed: 'Видалений акаунт',
  },
  tasks: {
    title: 'Час по задачах',
    task: 'Задача',
    estimate: 'Оцінка',
    spent: 'Витрачено',
    difference: 'Різниця',
    total: 'Разом',
    noEstimate: 'Без оцінки',
    overrun: 'Перевитрата',
  },
  empty: {
    title: 'Ще ніхто не записав час',
  },
} as const
