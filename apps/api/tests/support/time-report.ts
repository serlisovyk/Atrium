import type request from 'supertest'
import { timeReportResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { addStatuses, addTask } from './seed'
import { seedSprintProject, sprintsPath } from './sprints'
import { TEAM_SLUG } from './tasks'

export function sprintReportPath(id: string, query = '', key = 'WEB') {
  return sprintsPath(`/${id}/time-report${query}`, key)
}

export function periodReportPath(query = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/time-report${query}`
}

export function seedReportProject(isSprintsEnabled = true) {
  const seeded = seedSprintProject(isSprintsEnabled)

  const [status] = addStatuses(seeded.project.id, ['started'])

  const statusId = status?.id ?? ''

  const owner = seeded.users[WORKSPACE_ROLE.OWNER].id

  function addReportTask(changes: Parameters<typeof addTask>[3] = {}) {
    return addTask(seeded.project, statusId, owner, changes)
  }

  return { ...seeded, addReportTask }
}

export function readTimeReport(response: request.Response) {
  return timeReportResponseSchema.parse(response.body).report
}
