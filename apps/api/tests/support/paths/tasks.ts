import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'

export function tasksPath(key = PROJECT_KEY, slug = TEAM_SLUG, suffix = '') {
  return `/api/v1/workspaces/${slug}/projects/${key}/tasks${suffix}`
}

export function commentsPath(
  number = 1,
  suffix = '',
  key = PROJECT_KEY,
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/comments${suffix}`)
}

export function feedPath(
  number = 1,
  suffix = '',
  key = PROJECT_KEY,
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/feed${suffix}`)
}

export function linksPath(
  number = 1,
  suffix = '',
  key = PROJECT_KEY,
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/links${suffix}`)
}

export function timeEntriesPath(
  number = 1,
  suffix = '',
  key = PROJECT_KEY,
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/time-entries${suffix}`)
}

export const TIMER_PATH = '/api/v1/timer'

export function taskTimerPath(number = 1, key = PROJECT_KEY, slug = TEAM_SLUG) {
  return tasksPath(key, slug, `/${number}/timer`)
}

export function trashPath(suffix = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/trash${suffix}`
}
