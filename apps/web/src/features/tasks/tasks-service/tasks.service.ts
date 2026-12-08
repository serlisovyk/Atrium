import {
  statusesResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  type CreateTaskRequest,
  type UpdateTaskRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class TasksService extends BaseService {
  list(slug: string, key: string) {
    return this.get(API_ROUTES.projectTasks(slug, key), tasksResponseSchema)
  }

  create(slug: string, key: string, request: CreateTaskRequest) {
    return this.post(API_ROUTES.projectTasks(slug, key), taskResponseSchema, request)
  }

  update(slug: string, key: string, number: number, request: UpdateTaskRequest) {
    return this.patch(
      API_ROUTES.projectTask(slug, key, number),
      taskResponseSchema,
      request,
    )
  }

  remove(slug: string, key: string, number: number) {
    return this.delete(
      API_ROUTES.projectTask(slug, key, number),
      emptyResponseSchema,
    )
  }

  listStatuses(slug: string, key: string) {
    return this.get(API_ROUTES.projectStatuses(slug, key), statusesResponseSchema)
  }
}

export const tasksService = new TasksService()
