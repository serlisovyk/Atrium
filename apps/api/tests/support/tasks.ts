import { db } from './fake-prisma'
import { addProject, addStatuses, seedTeam } from './seed'

export const TEAM_SLUG = 'team'

export const UNKNOWN_ID = '0195d6c0-0000-7000-8000-000000000001'

export function tasksPath(key = 'WEB', slug = TEAM_SLUG, suffix = '') {
  return `/api/v1/workspaces/${slug}/projects/${key}/tasks${suffix}`
}

export function taskEventsOf(taskId: string) {
  return db.taskEvents
    .filter((event) => event.taskId === taskId)
    .map(({ type, actorId, before, after }) => ({ type, actorId, before, after }))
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
