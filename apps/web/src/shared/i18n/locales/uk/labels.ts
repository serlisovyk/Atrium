export const labels = {
  title: 'Мітки',
  loading: 'Завантаження міток',
  loadError: 'Не вдалося завантажити мітки',
  archived: 'Проєкт в архіві: відновіть його, щоб змінити мітки',
  empty: 'Міток ще немає',
  create: {
    label: 'Додати мітку',
    title: 'Нова мітка',
    submit: 'Додати',
  },
  update: {
    title: 'Змінити мітку',
    submit: 'Зберегти',
  },
  fields: {
    name: 'Назва',
    color: 'Колір',
  },
  delete: {
    title: 'Видалити мітку?',
    description: 'Мітку «{{name}}» буде видалено і знято з усіх задач.',
    confirm: 'Видалити',
  },
  actions: {
    edit: 'Змінити мітку {{name}}',
    remove: 'Видалити мітку {{name}}',
  },
} as const
