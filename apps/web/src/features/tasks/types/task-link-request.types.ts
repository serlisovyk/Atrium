import type { CreateTaskLinkRequest } from '@atrium/shared'

export interface TaskLinkRequest {
  projectKey: string
  number: number
  request: CreateTaskLinkRequest
}
