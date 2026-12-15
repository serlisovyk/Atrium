export const STATUS = {
  BACKLOG: 'Беклог',
  TODO: 'До виконання',
  DOING: 'В роботі',
  REVIEW: 'На перевірці',
  DONE: 'Готово',
  CANCELED: 'Скасовано',
} as const

export const CLOSED_STATUSES: readonly string[] = [STATUS.DONE, STATUS.CANCELED]

export const OWNER = 'olena'

export const DESIGNER = 'andrii'

export const DEVELOPER = 'sofiia'

export const BACKEND = 'taras'

export const GUEST = 'nadiia'

export const FRONTEND = 'bohdan'

export const TRANSLATOR = 'emma'

export const TIMER_MINUTES = 47
