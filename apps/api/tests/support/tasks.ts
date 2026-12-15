import { WORKSPACE_ROLE } from '@atrium/shared'
import { db } from './fake-prisma'
import { addProject, addStatuses, addTask, seedTeam } from './seed'

export const TEAM_SLUG = 'team'

export const UNKNOWN_ID = '0195d6c0-0000-7000-8000-000000000001'

export function tasksPath(key = 'WEB', slug = TEAM_SLUG, suffix = '') {
  return `/api/v1/workspaces/${slug}/projects/${key}/tasks${suffix}`
}

export function commentsPath(
  number = 1,
  suffix = '',
  key = 'WEB',
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/comments${suffix}`)
}

export function feedPath(number = 1, suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return tasksPath(key, slug, `/${number}/feed${suffix}`)
}

export function taskEventsOf(taskId: string) {
  return db.taskEvents
    .filter((event) => event.taskId === taskId)
    .map(({ type, actorId, before, after }) => ({ type, actorId, before, after }))
}

export function seedCommentedTask() {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[WORKSPACE_ROLE.OWNER].id,
  )

  return { ...seeded, task }
}

export function seedTaskProject() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, 'WEB')

  const statuses = addStatuses(project.id, [
    'backlog',
    'unstarted',
    'started',
    'done',
    'canceled',
  ])

  return { teamId, users, project, statuses }
}

export function linksPath(number = 1, suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return tasksPath(key, slug, `/${number}/links${suffix}`)
}

export function timeEntriesPath(
  number = 1,
  suffix = '',
  key = 'WEB',
  slug = TEAM_SLUG,
) {
  return tasksPath(key, slug, `/${number}/time-entries${suffix}`)
}

export const TIMER_PATH = '/api/v1/timer'

export function taskTimerPath(number = 1, key = 'WEB', slug = TEAM_SLUG) {
  return tasksPath(key, slug, `/${number}/timer`)
}

export function seedLinkedTasks() {
  const seeded = seedTaskProject()

  const [backlog = '', , , done = ''] = seeded.statuses.map(({ id }) => id)

  const ownerId = seeded.users[WORKSPACE_ROLE.OWNER].id

  const first = addTask(seeded.project, backlog, ownerId)

  const second = addTask(seeded.project, backlog, ownerId)

  return { ...seeded, backlog, done, first, second }
}

export function trashPath(suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/trash${suffix}`
}

export function trashedIds() {
  return db.tasks.filter(({ deletedAt }) => deletedAt !== null).map(({ id }) => id)
}

export const TRASHED_AT = new Date('2026-12-15T10:00:00.000Z')

export function seedTrash() {
  const seeded = seedTaskProject()

  const statusId = seeded.statuses[0]?.id ?? ''

  const ownerId = seeded.users[WORKSPACE_ROLE.OWNER].id

  const trash = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(seeded.project, statusId, ownerId, {
      deletedAt: TRASHED_AT,
      deletedById: ownerId,
      ...changes,
    })

  const live = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(seeded.project, statusId, ownerId, changes)

  return { ...seeded, statusId, ownerId, trash, live }
}
