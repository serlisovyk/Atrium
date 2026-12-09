import {
  statusesResponseSchema,
  taskCommentResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  type CreateTaskRequest,
  type TaskCommentRequest,
  type TaskFeedCursor,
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

  feed(
    slug: string,
    key: string,
    number: number,
    cursor: TaskFeedCursor | undefined,
  ) {
    return this.get(
      API_ROUTES.projectTaskFeed(slug, key, number),
      taskFeedResponseSchema,
      { params: { cursor } },
    )
  }

  createComment(
    slug: string,
    key: string,
    number: number,
    request: TaskCommentRequest,
  ) {
    return this.post(
      API_ROUTES.projectTaskComments(slug, key, number),
      taskCommentResponseSchema,
      request,
    )
  }

  updateComment(
    slug: string,
    key: string,
    number: number,
    commentId: string,
    request: TaskCommentRequest,
  ) {
    return this.patch(
      API_ROUTES.projectTaskComment(slug, key, number, commentId),
      taskCommentResponseSchema,
      request,
    )
  }

  removeComment(slug: string, key: string, number: number, commentId: string) {
    return this.delete(
      API_ROUTES.projectTaskComment(slug, key, number, commentId),
      emptyResponseSchema,
    )
  }
}

export const tasksService = new TasksService()
