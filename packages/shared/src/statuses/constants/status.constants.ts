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
