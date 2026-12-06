export const uk = {
  common: {
    cancel: 'Скасувати',
    retry: 'Спробувати ще раз',
  },
  shell: {
    nav: {
      overview: 'Огляд',
      tasks: 'Задачі',
      planner: 'Планувальник',
      documents: 'Документи',
      chat: 'Чат',
      members: 'Учасники',
      settings: 'Налаштування',
      log: 'Журнал',
    },
    soon: 'скоро',
    menu: 'Меню',
    close: 'Закрити',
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
    section: {
      title: 'Мова й тема',
      hint: 'Вибір зберігається в акаунті й діє на всіх пристроях.',
    },
  },
  account: {
    title: 'Акаунт',
    home: 'На головну',
    loading: 'Завантаження',
    loadError: 'Не вдалося завантажити профіль',
    profile: {
      title: 'Профіль',
      submit: 'Зберегти',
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
  },
  auth: {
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
      hint: 'Завершіть сеанси на всіх пристроях, зокрема на цьому.',
      logoutAll: 'Вийти на всіх пристроях',
      dialogTitle: 'Вийти на всіх пристроях?',
      question:
        'Вас буде вилогінено всюди, і на кожному пристрої доведеться увійти знову.',
      confirm: 'Вийти',
      cancel: 'Скасувати',
    },
  },
  passwordReset: {
    title: 'Новий пароль',
    submit: 'Зберегти пароль',
    loading: 'Перевіряємо посилання',
    loadError: 'Не вдалося перевірити посилання',
    fields: {
      password: 'Новий пароль',
      confirmPassword: 'Повторіть новий пароль',
    },
  },
  roles: {
    owner: 'Власник',
    admin: 'Адміністратор',
    member: 'Учасник',
    guest: 'Гість',
  },
  members: {
    title: 'Учасники',
    loading: 'Завантаження',
    loadError: 'Не вдалося завантажити учасників',
    all: 'Усі учасники',
    actionError: 'Не вдалося виконати дію. Спробуйте ще раз',
    changeRole: 'Змінити роль: {{name}}',
    remove: {
      label: 'Видалити: {{name}}',
      title: 'Видалити учасника?',
      description: '{{name}} втратить доступ до простору.',
      confirm: 'Видалити',
    },
    transfer: {
      sectionTitle: 'Передача власності',
      hint: 'Новий власник керує простором, а ви станете адміністратором.',
      label: 'Передати власність',
      title: 'Кому передати власність?',
      legend: 'Новий власник',
      empty: 'Немає кого обрати',
      submit: 'Передати',
    },
    leave: {
      label: 'Вийти з простору',
      title: 'Вийти з простору?',
      description: 'Ви втратите доступ до простору «{{name}}».',
      confirm: 'Вийти',
    },
  },
  invites: {
    title: 'Активні запрошення',
    loading: 'Завантаження',
    loadError: 'Не вдалося завантажити запрошення',
    empty: 'Активних запрошень немає',
    actionError: 'Не вдалося виконати дію. Спробуйте ще раз',
    item: {
      expires: 'Діє до {{date}}',
      uses: 'Використань: {{count}} з {{max}}',
      usesUnlimited: 'Використань: {{count}} (без ліміту)',
      author: 'Автор: {{name}}',
    },
    revoke: {
      label: 'Відкликати: {{role}}',
      title: 'Відкликати запрошення?',
      description:
        'Посилання перестане працювати: за ним більше не можна приєднатися до простору.',
      confirm: 'Відкликати',
    },
    open: 'Запросити',
    dialog: {
      title: 'Запросити до простору',
    },
    create: {
      submit: 'Створити',
    },
    link: {
      label: 'Посилання',
      hint: 'Посилання показується лише раз. Скопіюйте його зараз.',
      copy: 'Скопіювати',
      copied: 'Скопійовано',
      copyError: 'Не вдалося скопіювати. Виділіть посилання вручну',
      done: 'Готово',
    },
    fields: {
      role: 'Роль',
      expiresInDays: 'Термін дії',
      maxUses: 'Використання',
    },
    options: {
      expiresInDays: {
        '1': '1 день',
        '7': '7 днів',
        '30': '30 днів',
      },
      maxUses: {
        single: 'Одноразове',
        unlimited: 'Необмежене',
      },
    },
  },
  admin: {
    fields: {
      reason: 'Причина',
    },
    ban: {
      submit: 'Заблокувати',
    },
    users: {
      title: 'Користувачі',
      menu: 'Користувачі',
      loading: 'Завантаження',
      loadError: 'Не вдалося завантажити користувачів',
      empty: 'Нікого не знайдено',
      actionError: 'Не вдалося виконати дію. Спробуйте ще раз',
      search: {
        label: 'Пошук',
        submit: 'Знайти',
      },
      pager: {
        label: 'Сторінки',
        previous: 'Назад',
        next: 'Далі',
        status: 'Сторінка {{page}} з {{total}}',
      },
      item: {
        registered: 'Зареєстровано {{date}}',
        banned: 'Заблоковано',
        bannedAt: '{{date}}',
        reason: 'Причина: {{reason}}',
        ban: 'Заблокувати: {{name}}',
        banShort: 'Заблокувати',
        unban: 'Розблокувати: {{name}}',
        unbanShort: 'Розблокувати',
        resetLink: 'Посилання для скидання: {{name}}',
        resetLinkShort: 'Посилання для скидання',
      },
      ban: {
        title: 'Заблокувати акаунт: {{name}}',
      },
      unban: {
        title: 'Розблокувати акаунт?',
        description: 'Акаунт {{name}} знову зможе увійти.',
        confirm: 'Розблокувати',
      },
      resetLink: {
        title: 'Посилання для скидання пароля',
        label: 'Посилання',
        hint: 'Посилання показується лише раз: передайте його власнику акаунта зараз. Діє до {{date}}',
        copy: 'Скопіювати',
        copied: 'Скопійовано',
        copyError: 'Не вдалося скопіювати. Виділіть посилання вручну',
        done: 'Готово',
      },
    },
  },
  workspaces: {
    switcher: {
      label: 'Простори',
      create: 'Створити простір',
    },
    summary: {
      role: 'Ваша роль',
    },
    create: {
      title: 'Створіть простір',
      submit: 'Створити',
    },
    settings: {
      title: 'Налаштування',
    },
    update: {
      title: 'Назва й адреса',
      submit: 'Зберегти',
    },
    delete: {
      sectionTitle: 'Видалення простору',
      hint: 'Простір і всі його дані буде видалено назавжди.',
      label: 'Видалити простір',
      title: 'Видалити простір?',
      description:
        'Простір «{{name}}» і всі його дані буде видалено назавжди. Щоб підтвердити, введіть його назву.',
      submit: 'Видалити',
    },
    fields: {
      name: 'Назва',
      slug: 'Адреса',
      confirmName: 'Назва простору',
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
      MISMATCH: 'Паролі не збігаються',
    },
    form: {
      INVALID_CREDENTIALS: 'Невірна пошта або пароль',
      TOO_MANY_REQUESTS: 'Забагато спроб. Спробуйте пізніше',
      GENERAL: 'Щось пішло не так. Спробуйте ще раз',
    },
  },
  invite: {
    title: 'Запрошення до простору',
    loading: 'Перевіряємо посилання',
    loadError: 'Не вдалося перевірити посилання',
    role: 'Ваша роль: {{role}}',
    join: 'Приєднатися',
    joinError: 'Не вдалося приєднатися. Спробуйте ще раз',
    guestHint: 'Увійдіть або зареєструйтеся, щоб приєднатися',
  },
  invalidLink: {
    title: 'Посилання недійсне',
    text: 'Воно прострочене, вже використане або містить помилку. Попросіть нове.',
  },
  notFound: {
    title: 'Сторінку не знайдено',
    home: 'На головну',
  },
  overview: {
    title: 'Огляд',
  },
} as const
