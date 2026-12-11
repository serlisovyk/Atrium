import { tasksResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'
import type { TaskListRequest } from '../types'

class TaskListService extends BaseService {
  list(slug: string, key: string, request: TaskListRequest) {
    return this.get(API_ROUTES.projectTasks(slug, key), tasksResponseSchema, {
      params: request,
    })
  }
}

export const taskListService = new TaskListService()
