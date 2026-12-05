export const uk = {
  shell: {
    nav: {
      overview: 'Огляд',
      tasks: 'Задачі',
      planner: 'Планувальник',
      documents: 'Документи',
      chat: 'Чат',
    },
    soon: 'скоро',
    menu: 'Меню',
  },
  preferences: {
    theme: {
      label: 'Тема',
      system: 'Системна',
      light: 'Світла',
      dark: 'Темна',
    },
    language: {
      label: 'Мова',
      uk: 'Українська',
      en: 'English',
    },
  },
  auth: {
    login: {
      title: 'Вхід',
      submit: 'Увійти',
      noAccount: 'Ще немає акаунта?',
      toRegister: 'Зареєструватися',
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
      showPassword: 'Показати',
      hidePassword: 'Сховати',
    },
    logout: 'Вийти',
    pending: 'Зачекайте',
    formError: {
      INVALID_CREDENTIALS: 'Невірна пошта або пароль',
      TOO_MANY_REQUESTS: 'Забагато спроб. Спробуйте пізніше',
      GENERAL: 'Щось пішло не так. Спробуйте ще раз',
    },
  },
  forms: {
    pending: 'Зачекайте',
    showPassword: 'Показати',
    hidePassword: 'Сховати',
  },
  errors: {
    field: {
      REQUIRED: "Обов'язкове поле",
      TOO_SHORT: 'Занадто коротке значення',
      TOO_LONG: 'Занадто довге значення',
      INVALID_EMAIL: 'Введіть дійсну адресу пошти',
      INVALID: 'Некоректне значення',
      EMAIL_TAKEN: 'Ця пошта вже зареєстрована',
      SLUG_TAKEN: 'Ця адреса вже зайнята',
      WRONG_PASSWORD: 'Поточний пароль невірний',
    },
    form: {
      INVALID_CREDENTIALS: 'Невірна пошта або пароль',
      TOO_MANY_REQUESTS: 'Забагато спроб. Спробуйте пізніше',
      GENERAL: 'Щось пішло не так. Спробуйте ще раз',
    },
  },
  notFound: {
    title: 'Сторінку не знайдено',
    home: 'На головну',
  },
  overview: {
    title: 'Огляд',
    empty: "Тут з'явиться ваш простір",
  },
} as const
