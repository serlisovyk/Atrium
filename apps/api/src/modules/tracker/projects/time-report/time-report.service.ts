import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import {
  ERROR_CODE,
  SPRINT_STATE,
  type SprintTimeReportQuery,
  type TimeReportQuery,
  type TimeReportResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import {
  SPRINT_NOT_FOUND_MESSAGE,
  SPRINT_STATE_MESSAGE,
  SprintsService,
  type SprintRow,
} from '@modules/tracker/sprints'
import {
  toChartEvents,
  toCompletionMatcher,
  toCutoff,
} from '@modules/tracker/sprints/charts'
import { TaskReportsService, type TaskReportRow } from '@modules/tracker/tasks'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import {
  TimeEntriesService,
  type TimeEntryAuthorSum,
} from '@modules/tracker/time-entries'
import { isWorkspaceEditor, type WorkspaceContext } from '@modules/workspaces/access'
import { toDayOf } from '@shared/utils'
import {
  toRolledSums,
  toSprintPeriod,
  toSprintRows,
  toSprintSums,
  toParentMap,
  toSprintTimeline,
  toTimeReport,
} from './time-report.utils'
import type { ReportViewer, SprintTimeline } from './time-report.types'

@Injectable()
export class TimeReportService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly sprintsService: SprintsService,
    private readonly taskReportsService: TaskReportsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly usersService: UsersService,
  ) {}

  async ofSprint(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    query: SprintTimeReportQuery,
  ): Promise<TimeReportResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const sprint = await this.findReportSprint(projectId, id)

    const { tz } = query

    const now = new Date()

    const days = toSprintPeriod(sprint, now, tz)

    const sprintTaskIds = await this.taskHistoryService.findSprintTaskIds(sprint.id)

    const tasks = await this.taskReportsService.findSprintReportTasks(
      projectId,
      sprint.id,
      sprintTaskIds,
    )

    const taskIds = tasks.map((task) => task.id)

    const links = await this.taskReportsService.findSubtaskLinks(taskIds)

    const parentOf = toParentMap(links)

    const timelines = await this.findTimelines(sprint, tasks, tz, now)

    const entries = await this.timeEntriesService.sumByTaskAuthorDay(
      [...taskIds, ...links.map((link) => link.id)],
      new Date(days.from),
      new Date(days.to),
    )

    const sums = toSprintSums({ entries, parentOf, timelines, sprintId: sprint.id })

    const listed = toSprintRows({
      tasks,
      sums,
      timelines,
      sprintId: sprint.id,
      lastDay: days.to,
    })

    const { number, name } = sprint

    const names = await this.findNames(sums)

    const report = toTimeReport({
      period: { ...days, timeZone: tz },
      sprint: { id: sprint.id, number, name },
      projectKey: key,
      tasks: listed,
      sums,
      names,
      viewer: this.toViewer(context, userId),
    })

    return { report }
  }

  async ofPeriod(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: TimeReportQuery,
  ): Promise<TimeReportResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const { from, to } = query

    const entries = await this.timeEntriesService.sumByTaskAndAuthor(
      projectId,
      new Date(from),
      new Date(to),
    )

    const tasks = await this.taskReportsService.findReportTasks(
      projectId,
      entries.map(({ taskId }) => taskId),
    )

    const sums = toRolledSums(entries, toParentMap(tasks))

    const topTasks = tasks.filter(({ parentId }) => parentId === null)

    const names = await this.findNames(sums)

    const report = toTimeReport({
      period: { from, to, timeZone: null },
      sprint: null,
      projectKey: key,
      tasks: topTasks,
      sums,
      names,
      viewer: this.toViewer(context, userId),
    })

    return { report }
  }

  private async findReportSprint(projectId: string, id: string): Promise<SprintRow> {
    const sprint = await this.sprintsService.findOne(projectId, id)

    if (!sprint) throw new NotFoundException(SPRINT_NOT_FOUND_MESSAGE)

    if (sprint.state !== SPRINT_STATE.PLANNED) return sprint

    throw new ConflictException({
      message: SPRINT_STATE_MESSAGE,
      code: ERROR_CODE.SPRINT_STATE,
    })
  }

  private toViewer(context: WorkspaceContext, userId: string): ReportViewer {
    return { userId, canSeeAll: isWorkspaceEditor(context.role) }
  }

  private async findTimelines(
    sprint: SprintRow,
    tasks: readonly TaskReportRow[],
    timeZone: string,
    now: Date,
  ): Promise<Map<string, SprintTimeline>> {
    const rows = await this.taskHistoryService.findChartEvents(
      tasks.map(({ id }) => id),
    )

    const events = toChartEvents(
      rows,
      toDayOf(timeZone),
      toCompletionMatcher(sprint, toCutoff(sprint, now)),
    )

    return new Map(
      tasks.map((task) => [
        task.id,
        toSprintTimeline(
          task,
          events.filter(({ taskId }) => taskId === task.id),
        ),
      ]),
    )
  }

  private async findNames(
    sums: readonly TimeEntryAuthorSum[],
  ): Promise<ReadonlyMap<string, string>> {
    const authorIds = [...new Set(sums.map(({ authorId }) => authorId))]

    const users = await this.usersService.findSummariesByIds(authorIds)

    return new Map(users.map(({ id, name }) => [id, name]))
  }
}
