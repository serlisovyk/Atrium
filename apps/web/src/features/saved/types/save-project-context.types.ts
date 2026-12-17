import type { ProjectResponse } from '@atrium/shared'
import type { SaveContext } from './save-context.types'

export interface SaveProjectContext extends SaveContext {
  previousProject: ProjectResponse | undefined
}
