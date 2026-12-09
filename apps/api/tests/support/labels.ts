import { TEAM_SLUG } from './tasks'

export function labelsPath(suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/labels${suffix}`
}
