import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'

export function labelsPath(suffix = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/labels${suffix}`
}
