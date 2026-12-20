import { TEAM_SLUG } from '@tests/support/constants'
import { sprintsPath } from './sprints'

export function sprintReportPath(id: string, query = '', key = 'WEB') {
  return sprintsPath(`/${id}/time-report${query}`, key)
}

export function periodReportPath(query = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/time-report${query}`
}
