import {
  startTimerResponseSchema,
  statusesResponseSchema,
  stopTimerResponseSchema,
  taskAttachmentResponseSchema,
  taskAttachmentsResponseSchema,
  taskDetailResponseSchema,
  taskLinksResponseSchema,
  taskTemplatesResponseSchema,
  taskCommentResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  timeEntriesResponseSchema,
  timeEntryResponseSchema,
  timerResponseSchema,
  type CreateTaskAttachmentRequest,
  type CreateTaskFromTemplateRequest,
  type CreateTaskLinkRequest,
  type CreateTaskRequest,
  type CreateTimeEntryRequest,
  type StartTimerRequest,
  type TaskCommentRequest,
  type TaskFeedCursor,
  type UpdateTaskRequest,
  type UpdateTimeEntryRequest,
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

  createFromTemplate(
    slug: string,
    key: string,
    templateId: string,
    request: CreateTaskFromTemplateRequest,
  ) {
    return this.post(
      API_ROUTES.projectTaskTemplateTasks(slug, key, templateId),
      taskResponseSchema,
      request,
    )
  }

  listTemplates(slug: string, key: string) {
    return this.get(
      API_ROUTES.projectTaskTemplates(slug, key),
      taskTemplatesResponseSchema,
    )
  }

  update(slug: string, key: string, number: number, request: UpdateTaskRequest) {
    return this.patch(
      API_ROUTES.projectTask(slug, key, number),
      taskResponseSchema,
      request,
    )
  }

  attachments(slug: string, key: string, number: number) {
    return this.get(
      API_ROUTES.projectTaskAttachments(slug, key, number),
      taskAttachmentsResponseSchema,
    )
  }

  createAttachment(
    slug: string,
    key: string,
    number: number,
    request: CreateTaskAttachmentRequest,
  ) {
    return this.post(
      API_ROUTES.projectTaskAttachments(slug, key, number),
      taskAttachmentResponseSchema,
      request,
    )
  }

  removeAttachment(slug: string, key: string, number: number, attachmentId: string) {
    return this.delete(
      API_ROUTES.projectTaskAttachment(slug, key, number, attachmentId),
      emptyResponseSchema,
    )
  }

  async links(slug: string, key: string, number: number) {
    const { links } = await this.get(
      API_ROUTES.projectTask(slug, key, number),
      taskDetailResponseSchema,
    )

    return { links }
  }

  createLink(
    slug: string,
    key: string,
    number: number,
    request: CreateTaskLinkRequest,
  ) {
    return this.post(
      API_ROUTES.projectTaskLinks(slug, key, number),
      taskLinksResponseSchema,
      request,
    )
  }

  removeLink(slug: string, key: string, number: number, linkId: string) {
    return this.delete(
      API_ROUTES.projectTaskLink(slug, key, number, linkId),
      emptyResponseSchema,
    )
  }

  remove(slug: string, key: string, number: number) {
    return this.delete(
      API_ROUTES.projectTask(slug, key, number),
      emptyResponseSchema,
    )
  }

  restore(slug: string, key: string, number: number) {
    return this.post(
      API_ROUTES.projectTaskRestore(slug, key, number),
      taskResponseSchema,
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

  timeEntries(slug: string, key: string, number: number, page: number) {
    return this.get(
      API_ROUTES.projectTaskTimeEntries(slug, key, number),
      timeEntriesResponseSchema,
      { params: { page } },
    )
  }

  createTimeEntry(
    slug: string,
    key: string,
    number: number,
    request: CreateTimeEntryRequest,
  ) {
    return this.post(
      API_ROUTES.projectTaskTimeEntries(slug, key, number),
      timeEntryResponseSchema,
      request,
    )
  }

  updateTimeEntry(
    slug: string,
    key: string,
    number: number,
    entryId: string,
    request: UpdateTimeEntryRequest,
  ) {
    return this.patch(
      API_ROUTES.projectTaskTimeEntry(slug, key, number, entryId),
      timeEntryResponseSchema,
      request,
    )
  }

  removeTimeEntry(slug: string, key: string, number: number, entryId: string) {
    return this.delete(
      API_ROUTES.projectTaskTimeEntry(slug, key, number, entryId),
      emptyResponseSchema,
    )
  }

  timer() {
    return this.get(API_ROUTES.TIMER, timerResponseSchema)
  }

  startTimer(slug: string, key: string, number: number, request: StartTimerRequest) {
    return this.post(
      API_ROUTES.projectTaskTimer(slug, key, number),
      startTimerResponseSchema,
      request,
    )
  }

  stopTimer() {
    return this.post(API_ROUTES.TIMER_STOP, stopTimerResponseSchema)
  }
}

export const tasksService = new TasksService()
