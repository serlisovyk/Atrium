export const taskTemplates = {
  title: 'Шаблони',
  loading: 'Завантаження шаблонів',
  loadError: 'Не вдалося завантажити шаблони',
  empty: 'Шаблонів ще немає',
  archived: 'Проєкт в архіві: відновіть його, щоб змінити шаблони',
  fields: {
    name: 'Назва',
    titlePrefix: 'Початок назви задачі',
  },
  actions: {
    edit: 'Змінити шаблон {{name}}',
    remove: 'Видалити шаблон {{name}}',
  },
  create: {
    label: 'Додати шаблон',
    title: 'Новий шаблон',
    submit: 'Додати',
  },
  update: {
    title: 'Змінити шаблон',
    submit: 'Зберегти',
  },
  delete: {
    title: 'Видалити шаблон?',
    description:
      'Шаблон «{{name}}» буде видалено. Створені з нього задачі не зміняться.',
    confirm: 'Видалити',
  },
} as const
