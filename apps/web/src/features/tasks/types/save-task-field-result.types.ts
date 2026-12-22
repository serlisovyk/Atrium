import type { Task } from '@atrium/shared'

export interface SaveTaskFieldResult {
  failure?: string
  updatedAt?: string
  conflictTask?: Task
  isSaved: boolean
}
