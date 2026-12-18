import type { ProjectResponse, ProjectsResponse } from '@atrium/shared'
import type { SaveContext } from './save-context.types'

export interface SaveProjectContext extends SaveContext {
  previousProject: ProjectResponse | undefined
  previousProjects: ProjectsResponse | undefined
}
