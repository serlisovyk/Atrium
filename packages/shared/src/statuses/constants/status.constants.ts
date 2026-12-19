export const STATUS_CATEGORY = {
  BACKLOG: 'backlog',
  UNSTARTED: 'unstarted',
  STARTED: 'started',
  DONE: 'done',
  CANCELED: 'canceled',
} as const

export const OPEN_STATUS_CATEGORIES = [
  STATUS_CATEGORY.BACKLOG,
  STATUS_CATEGORY.UNSTARTED,
  STATUS_CATEGORY.STARTED,
] as const

export const CLOSED_STATUS_CATEGORIES = [
  STATUS_CATEGORY.DONE,
  STATUS_CATEGORY.CANCELED,
] as const

export const STATUS_COLOR = {
  GRAY: 'gray',
  BLUE: 'blue',
  GREEN: 'green',
  YELLOW: 'yellow',
  ORANGE: 'orange',
  RED: 'red',
  PURPLE: 'purple',
  PINK: 'pink',
} as const

export const DEFAULT_STATUS_COLOR = STATUS_COLOR.GRAY

export const STATUS_NAME_MIN_LENGTH = 1

export const STATUS_NAME_MAX_LENGTH = 50

export const DEFAULT_STATUSES = {
  en: [
    { name: 'Backlog', color: STATUS_COLOR.GRAY, category: STATUS_CATEGORY.BACKLOG },
    { name: 'To do', color: STATUS_COLOR.BLUE, category: STATUS_CATEGORY.UNSTARTED },
    {
      name: 'In progress',
      color: STATUS_COLOR.YELLOW,
      category: STATUS_CATEGORY.STARTED,
    },
    {
      name: 'Review',
      color: STATUS_COLOR.PURPLE,
      category: STATUS_CATEGORY.STARTED,
    },
    { name: 'Done', color: STATUS_COLOR.GREEN, category: STATUS_CATEGORY.DONE },
    {
      name: 'Canceled',
      color: STATUS_COLOR.RED,
      category: STATUS_CATEGORY.CANCELED,
    },
  ],
  uk: [
    { name: 'Беклог', color: STATUS_COLOR.GRAY, category: STATUS_CATEGORY.BACKLOG },
    {
      name: 'До виконання',
      color: STATUS_COLOR.BLUE,
      category: STATUS_CATEGORY.UNSTARTED,
    },
    {
      name: 'В роботі',
      color: STATUS_COLOR.YELLOW,
      category: STATUS_CATEGORY.STARTED,
    },
    {
      name: 'На перевірці',
      color: STATUS_COLOR.PURPLE,
      category: STATUS_CATEGORY.STARTED,
    },
    { name: 'Готово', color: STATUS_COLOR.GREEN, category: STATUS_CATEGORY.DONE },
    {
      name: 'Скасовано',
      color: STATUS_COLOR.RED,
      category: STATUS_CATEGORY.CANCELED,
    },
  ],
} as const

export const STATUSES_PER_PROJECT_MAX = 50
