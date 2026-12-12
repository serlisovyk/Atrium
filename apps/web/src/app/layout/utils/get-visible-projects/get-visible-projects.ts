import type { Project } from '@atrium/shared'
import { SIDEBAR_PROJECTS_LIMIT } from '../../constants'

export function getVisibleProjects(
  projects: Project[],
  openKey: string | undefined,
) {
  const firstProjects = projects.slice(0, SIDEBAR_PROJECTS_LIMIT)

  const openProject = projects
    .slice(SIDEBAR_PROJECTS_LIMIT)
    .find(({ key }) => key === openKey)

  return openProject ? [...firstProjects, openProject] : firstProjects
}
