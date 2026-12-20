import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'

export function sprintsPath(suffix = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/sprints${suffix}`
}
