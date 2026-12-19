import type { InfiniteData } from '@tanstack/react-query'
import type { SavedResponse } from '@atrium/shared'
import type { SavedProjects } from './saved-projects.types'

export interface SaveContext {
  previousSavedList: InfiniteData<SavedResponse> | undefined
  previousSavedProjects: SavedProjects | undefined
}
