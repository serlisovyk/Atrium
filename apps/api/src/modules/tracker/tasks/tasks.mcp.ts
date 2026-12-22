import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { TASK_ASSIGNEE_FILTER } from '@atrium/shared'
import { getMcpUserId } from '@modules/identity/mcp'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TasksReadService } from './tasks-read.service'
import { TasksGetTool, TasksListTool } from './tasks.tools'
import { parseTaskKey, toTaskSummary } from './tasks.utils'
import type { GetTaskToolInput, ListTasksToolInput } from './tasks.types'

@Injectable()
export class TasksMcp {
  constructor(
    private readonly tasksReadService: TasksReadService,
    private readonly statusesService: StatusesService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @TasksListTool()
  async listTasks(input: ListTasksToolInput, mcpContext: McpContext) {
    const { slug, key, status, assignee, ...filters } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const statusIds = await this.findStatusFilter(projectId, status)

    const assignees = await this.findAssigneeFilter(context, assignee)

    const { tasks, total } = await this.tasksReadService.list(context, userId, key, {
      ...filters,
      statusId: statusIds,
      assignee: assignees,
    })

    const summaries = tasks.map(toTaskSummary)

    return { tasks: summaries, total }
  }

  @TasksGetTool()
  async getTask(input: GetTaskToolInput, mcpContext: McpContext) {
    const { slug, task } = input
    const { projectKey, number } = parseTaskKey(task)
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    const detail = await this.tasksReadService.open(
      context,
      userId,
      projectKey,
      number,
    )

    const subtasks = await this.tasksReadService.findSubtasks(
      projectKey,
      detail.task.id,
    )

    const summaries = subtasks.map(toTaskSummary)

    return { ...detail, subtasks: summaries }
  }

  private async findStatusFilter(
    projectId: string,
    name: string | undefined,
  ): Promise<string[] | undefined> {
    if (name === undefined) return

    const { id } = await this.statusesService.findByName(projectId, name)

    return [id]
  }

  private async findAssigneeFilter(
    { workspace }: WorkspaceContext,
    assignee: string | undefined,
  ): Promise<string[] | undefined> {
    if (assignee === undefined) return

    const keywords: readonly string[] = Object.values(TASK_ASSIGNEE_FILTER)

    if (keywords.includes(assignee)) return [assignee]

    const userId = await this.workspaceAccessService.resolveMemberIdByEmail(
      workspace.id,
      assignee,
    )

    return [userId]
  }
}
