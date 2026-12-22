export const preferences = {
  menu: {
    label: 'Мова та вигляд',
  },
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
  accessibility: {
    label: 'Доступність',
    info: 'Інформація',
    reset: 'Скинути',
    textSize: {
      label: 'Розмір тексту',
      standard: 'Стандартний',
      large: 'Великий',
      xlarge: 'Дуже великий',
    },
    highContrast: {
      label: 'Високий контраст',
      hint: 'Темніший текст і чіткіші межі.',
    },
    underlineLinks: {
      label: 'Підкреслювати посилання',
      hint: 'Кожне посилання в тексті підкреслено.',
    },
    reduceMotion: {
      label: 'Менше анімацій',
      hint: 'Вимикає анімації застосунку. Налаштування системи враховується завжди.',
    },
  },
} as const
