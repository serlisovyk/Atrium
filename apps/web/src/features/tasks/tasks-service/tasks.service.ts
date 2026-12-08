import { statusesResponseSchema, tasksResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class TasksService extends BaseService {
  list(slug: string, key: string) {
    return this.get(API_ROUTES.projectTasks(slug, key), tasksResponseSchema)
  }

  listStatuses(slug: string, key: string) {
    return this.get(API_ROUTES.projectStatuses(slug, key), statusesResponseSchema)
  }
}

export const tasksService = new TasksService()
