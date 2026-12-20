import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { sprintsPath } from './sprints'

export function sprintReportPath(id: string, query = '', key = PROJECT_KEY) {
  return sprintsPath(`/${id}/time-report${query}`, key)
}

export function periodReportPath(query = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/time-report${query}`
}
