import type { ProjectVisibility } from '@modules/tracker/projects/access'

export interface VisibleTextsSearch {
  visibility: ProjectVisibility
  userId: string
  ids: string[]
}

export interface ReferencedFile {
  id: string
}
