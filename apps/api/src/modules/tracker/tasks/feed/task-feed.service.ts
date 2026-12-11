import { Injectable, NotFoundException } from '@nestjs/common'
import type { TaskFeedQuery, TaskFeedResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { TASK_NOT_FOUND_MESSAGE } from '../tasks.constants'
import {
  FEED_ORDER,
  TASK_COMMENT_FEED_SELECT,
  TASK_EVENT_FEED_SELECT,
} from './task-feed.constants'
import type { FeedCursor, FeedEntry } from './task-feed.types'
import {
  collectReferences,
  decodeFeedCursor,
  encodeFeedCursor,
  mergeFeedEntries,
  toCommentEntry,
  toEventEntry,
  toFeedItem,
  toFeedLabels,
  toFeedStatuses,
  toFeedUsers,
  toOlderThan,
} from './task-feed.utils'

@Injectable()
export class TaskFeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly usersService: UsersService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    { cursor, limit }: TaskFeedQuery,
  ): Promise<TaskFeedResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.findTaskId(projectId, number)

    const before = cursor ? decodeFeedCursor(cursor) : undefined

    const entries = await this.findEntries(taskId, limit + 1, before)

    const page = entries.slice(0, limit)

    const lastEntry = page.at(-1)

    const nextCursor =
      lastEntry && entries.length > limit ? encodeFeedCursor(lastEntry) : null

    const { userIds, statusIds, labelIds } = collectReferences(page)

    const [userRows, statusRows, labelRows] = await Promise.all([
      this.usersService.findSummariesByIds(userIds),
      this.statusesService.findByIds(projectId, statusIds),
      this.labelsService.findByIds(projectId, labelIds),
    ])

    const users = toFeedUsers(userRows)

    const statuses = toFeedStatuses(statusRows)

    const labels = toFeedLabels(labelRows)

    const items = page.map((entry) => toFeedItem(entry, users, statuses, labels))

    return { items, nextCursor }
  }

  private async findEntries(
    taskId: string,
    size: number,
    before?: FeedCursor,
  ): Promise<FeedEntry[]> {
    const where = { taskId, ...(before && toOlderThan(before)) }

    const [events, comments] = await Promise.all([
      this.prisma.taskEvent.findMany({
        where,
        select: TASK_EVENT_FEED_SELECT,
        orderBy: [...FEED_ORDER],
        take: size,
      }),
      this.prisma.taskComment.findMany({
        where,
        select: TASK_COMMENT_FEED_SELECT,
        orderBy: [...FEED_ORDER],
        take: size,
      }),
    ])

    return mergeFeedEntries(
      events.map(toEventEntry),
      comments.map(toCommentEntry),
      size,
    )
  }

  private async findTaskId(projectId: string, number: number): Promise<string> {
    const task = await this.prisma.task.findFirst({
      where: { projectId, number },
      select: { id: true },
    })

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task.id
  }
}
