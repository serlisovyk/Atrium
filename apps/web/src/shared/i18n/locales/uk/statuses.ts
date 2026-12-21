export const statuses = {
  title: 'Статуси',
  loading: 'Завантаження статусів',
  loadError: 'Не вдалося завантажити статуси',
  archived: 'Проєкт в архіві: відновіть його, щоб змінити статуси',
  create: {
    label: 'Додати статус',
    title: 'Новий статус',
    submit: 'Додати',
  },
  update: {
    title: 'Змінити статус',
    submit: 'Зберегти',
  },
  fields: {
    name: 'Назва',
    color: 'Колір',
    category: 'Категорія',
    moveTo: 'Перенести задачі до',
  },
  delete: {
    title: 'Видалити статус?',
    withTasks: 'Задач у статусі: {{count}}. Оберіть, куди їх перенести.',
    withoutTasks: 'Статус «{{name}}» буде видалено.',
    loading: 'Завантаження задач',
    loadError: 'Не вдалося завантажити задачі проєкту',
    submit: 'Видалити',
  },
  actions: {
    moveUp: 'Підняти статус {{name}}',
    moveDown: 'Опустити статус {{name}}',
    edit: 'Змінити статус {{name}}',
    remove: 'Видалити статус {{name}}',
  },
  options: {
    category: {
      backlog: 'Беклог',
      unstarted: 'Не розпочато',
      started: 'У роботі',
      done: 'Виконано',
      canceled: 'Скасовано',
    },
    color: {
      gray: 'Сірий',
      blue: 'Синій',
      green: 'Зелений',
      yellow: 'Жовтий',
      orange: 'Помаранчевий',
      red: 'Червоний',
      purple: 'Фіолетовий',
      pink: 'Рожевий',
    },
  },
} as const
