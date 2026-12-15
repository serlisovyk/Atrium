import type { StatusCategory } from '@atrium/shared'

export interface StatusRef {
  id: string
  category: StatusCategory
}

export interface TaskPoints {
  points: number | null
}

export interface SprintTask {
  id: string
  sprintId: string | null
}

export interface AssignedTask {
  id: string
  projectId: string
}
