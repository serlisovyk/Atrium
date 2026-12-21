export const auth = {
  login: {
    title: 'Вхід',
    submit: 'Увійти',
    noAccount: 'Ще немає акаунта?',
    toRegister: 'Зареєструватися',
    resetDone: 'Пароль змінено. Увійдіть з новим паролем.',
  },
  register: {
    title: 'Реєстрація',
    submit: 'Зареєструватися',
    hasAccount: 'Вже є акаунт?',
    toLogin: 'Увійти',
    passwordHint: 'Щонайменше {{min}} символів',
  },
  fields: {
    name: "Ім'я",
    email: 'Електронна пошта',
    password: 'Пароль',
  },
  rememberedPassword: 'Згадали пароль?',
  logout: 'Вийти',
  sessions: {
    title: 'Сеанси',
    hint: 'Вийдіть на цьому пристрої або завершіть сеанси на всіх.',
    logoutAll: 'Вийти на всіх пристроях',
    dialogTitle: 'Вийти на всіх пристроях?',
    question:
      'Вас буде вилогінено всюди, і на кожному пристрої доведеться увійти знову.',
    confirm: 'Вийти',
    cancel: 'Скасувати',
  },
} as const
