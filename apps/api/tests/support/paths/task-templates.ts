import { TEAM_SLUG } from '@tests/support/constants'

export function taskTemplatesPath(suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/task-templates${suffix}`
}
