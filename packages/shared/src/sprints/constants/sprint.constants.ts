export const SPRINT_STATE = {
  PLANNED: 'planned',
  ACTIVE: 'active',
  COMPLETED: 'completed',
} as const

export const SPRINT_NAME_MIN_LENGTH = 1

export const SPRINT_NAME_MAX_LENGTH = 100

export const SPRINT_GOAL_MAX_LENGTH = 1000

export const SPRINT_DATES_ORDER_ISSUE = { path: ['endDate'] }

export const SPRINT_VELOCITY_MAX = 10

export const TIME_ZONE_DEFAULT = 'UTC'

export const SPRINT_BURNDOWN_DAYS_MAX = 366

export const TIME_ZONE_PROBE_LOCALE = 'en-US'

export const TIME_ZONE_NAME_PATTERN = /^[A-Za-z]/

export const SPRINTS_PER_PROJECT_MAX = 200
