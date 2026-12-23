export const common = {
  deletedUser: 'Видалений користувач',
  cancel: 'Скасувати',
  draftRestored: 'Відновлено чернетку',
  retry: 'Спробувати ще раз',
  showMore: 'Показати ще',
  dateRange: '{{start}} – {{end}}',
  filters: {
    search: 'Пошук',
    button: 'Фільтри',
    active: 'Активні фільтри',
    chip: '{{label}}: {{text}}',
    removeFilter: 'Зняти фільтр: {{label}}',
    empty: 'Нічого не знайдено',
    remove: 'Прибрати: {{name}}',
    reset: 'Скинути фільтри',
    notFound: {
      title: 'Нічого не знайдено',
      description: 'Змініть або скиньте фільтри',
    },
  },
  pager: {
    label: 'Сторінки',
    previous: 'Назад',
    next: 'Далі',
    status: 'Сторінка {{page}} з {{total}}',
  },
} as const

export const markdown = {
  unknownMention: 'невідомий',
  picture: {
    loading: 'Завантаження зображення',
    unavailable: 'Зображення недоступне',
  },
} as const

export const invalidLink = {
  title: 'Посилання недійсне',
  text: 'Воно прострочене, вже використане або містить помилку. Попросіть нове.',
} as const

export const notFound = {
  title: 'Сторінку не знайдено',
  home: 'На головну',
} as const

export const errorPage = {
  title: 'Щось пішло не так',
  text: 'Сторінку не вдалося показати. Спробуйте ще раз або поверніться на головну.',
  retry: 'Спробувати ще раз',
  home: 'На головну',
} as const
