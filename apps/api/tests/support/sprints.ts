import { addProject, seedTeam } from './seed'
import { TEAM_SLUG } from './tasks'

export function sprintsPath(suffix = '', key = 'WEB', slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/sprints${suffix}`
}

export function seedSprintProject(isEnabled = true) {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, 'WEB', { sprintsEnabled: isEnabled })

  return { teamId, users, project }
}
