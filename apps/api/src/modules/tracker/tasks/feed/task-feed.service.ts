import { Injectable } from '@nestjs/common'
import type { TaskFeedQuery, TaskFeedResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService } from '@modules/tracker/sprints'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { TasksReadService } from '../tasks-read.service'
import type { FeedCursor } from '../tasks.types'
import { TaskCommentsService } from '../comments'
import { TaskHistoryService } from '../history'
import {
  collectReferences,
  decodeFeedCursor,
  encodeFeedCursor,
  mergeFeedEntries,
  toCommentEntry,
  toEventEntry,
  toFeedItem,
  toFeedLabels,
  toFeedSprints,
  toFeedTasks,
  toFeedStatuses,
  toFeedUsers,
} from './task-feed.utils'
import type { FeedEntry } from './task-feed.types'

@Injectable()
export class TaskFeedService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly usersService: UsersService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly sprintsService: SprintsService,
    private readonly tasksReadService: TasksReadService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly taskCommentsService: TaskCommentsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    query: TaskFeedQuery,
  ): Promise<TaskFeedResponse> {
    const { cursor, limit } = query

    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const before = cursor ? decodeFeedCursor(cursor) : undefined

    const entries = await this.findEntries(taskId, limit + 1, before)

    const page = entries.slice(0, limit)

    const lastEntry = page.at(-1)

    const nextCursor =
      lastEntry && entries.length > limit ? encodeFeedCursor(lastEntry) : null

    const { userIds, statusIds, labelIds, sprintIds, taskIds } =
      collectReferences(page)

    const [userRows, statusRows, labelRows, sprintRows, taskRows] =
      await Promise.all([
        this.usersService.findSummariesByIds(userIds),
        this.statusesService.findByIds(projectId, statusIds),
        this.labelsService.findByIds(projectId, labelIds),
        this.sprintsService.findRefs(projectId, sprintIds),
        this.tasksReadService.findRefs(context, userId, taskIds),
      ])

    const lookups = {
      users: toFeedUsers(userRows),
      statuses: toFeedStatuses(statusRows),
      labels: toFeedLabels(labelRows),
      sprints: toFeedSprints(sprintRows),
      tasks: toFeedTasks(taskRows),
    }

    const items = page.map((entry) => toFeedItem(entry, lookups))

    return { items, nextCursor }
  }

  private async findEntries(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<FeedEntry[]> {
    const [events, comments] = await Promise.all([
      this.taskHistoryService.findFeedPage(taskId, size, before),
      this.taskCommentsService.findFeedPage(taskId, size, before),
    ])

    return mergeFeedEntries(
      events.map(toEventEntry),
      comments.map(toCommentEntry),
      size,
    )
  }
}
