export const account = {
  loading: 'Завантаження',
  loadError: 'Не вдалося завантажити профіль',
  profile: {
    title: 'Профіль',
    submit: 'Зберегти',
  },
  avatar: {
    changeLabel: 'Змінити аватар',
    removeLabel: 'Прибрати аватар',
    removeTitle: 'Прибрати аватар?',
    removeDescription: 'Замість картинки знову будуть ваші ініціали.',
  },
  password: {
    title: 'Пароль',
    submit: 'Змінити пароль',
    changed: 'Пароль змінено. На інших пристроях вас вилогінено.',
  },
  fields: {
    name: "Ім'я",
    currentPassword: 'Поточний пароль',
    newPassword: 'Новий пароль',
    confirmPassword: 'Повторіть новий пароль',
  },
} as const
