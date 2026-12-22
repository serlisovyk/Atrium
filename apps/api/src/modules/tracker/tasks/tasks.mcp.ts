import { BadRequestException, Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { TASK_ASSIGNEE_FILTER } from '@atrium/shared'
import { getMcpUserId } from '@modules/identity/mcp'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsLookupService, type SprintsProject } from '@modules/tracker/sprints'
import { StatusesService } from '@modules/tracker/statuses'
import {
  NON_GUEST_ROLES,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TasksMoveService } from './tasks-move.service'
import { TasksReadService } from './tasks-read.service'
import { TasksService } from './tasks.service'
import {
  TasksCreateTool,
  TasksDeleteTool,
  TasksGetTool,
  TasksListTool,
  TasksMoveTool,
  TasksUpdateTool,
} from './tasks.tools'
import { parseTaskKey, toFilterValues, toTaskSummary } from './tasks.utils'
import { OTHER_PROJECT_TASK_MESSAGE } from './tasks.constants'
import type {
  CreateTaskToolInput,
  ListTasksToolInput,
  MoveTaskToolInput,
  TaskToolInput,
  UpdateTaskToolInput,
} from './tasks.types'
import { TaskTrashService } from './trash'

@Injectable()
export class TasksMcp {
  constructor(
    private readonly tasksService: TasksService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksMoveService: TasksMoveService,
    private readonly taskTrashService: TaskTrashService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly sprintsLookupService: SprintsLookupService,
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

    const statusId = await this.findStatusId(projectId, status)

    const assignees = await this.findAssigneeFilter(context, assignee)

    const { tasks, total } = await this.tasksReadService.list(context, userId, key, {
      ...filters,
      statusId: toFilterValues(statusId),
      assignee: assignees,
    })

    const summaries = tasks.map(toTaskSummary)

    return { tasks: summaries, total }
  }

  @TasksGetTool()
  async getTask(input: TaskToolInput, mcpContext: McpContext) {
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

  @TasksCreateTool()
  async createTask(input: CreateTaskToolInput, mcpContext: McpContext) {
    const { slug, key, status, assignee, parent, labels, sprint, ...fields } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug, [
      ...NON_GUEST_ROLES,
    ])

    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const projectId = project.id

    const statusId = await this.findStatusId(projectId, status)

    const assigneeId = await this.findAssigneeId(context, assignee)

    const parentId = await this.findSiblingId(projectId, key, parent)

    const labelIds = await this.findLabelIds(projectId, labels)

    const sprintId = await this.findSprintId(project, sprint)

    return this.tasksService.create(context, userId, key, {
      ...fields,
      statusId,
      assigneeId: assigneeId ?? null,
      parentId: parentId ?? null,
      labelIds,
      sprintId: sprintId ?? null,
    })
  }

  @TasksUpdateTool()
  async updateTask(input: UpdateTaskToolInput, mcpContext: McpContext) {
    const { slug, task, assignee, parent, labels, sprint, ...changes } = input
    const { projectKey, number } = parseTaskKey(task)
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      projectKey,
    )

    const projectId = project.id

    const assigneeId = await this.findAssigneeId(context, assignee)

    const parentId = await this.findSiblingId(projectId, projectKey, parent)

    const labelIds = await this.findLabelIds(projectId, labels)

    const sprintId = await this.findSprintId(project, sprint)

    return this.tasksService.change(context, userId, projectKey, number, {
      ...changes,
      assigneeId,
      parentId,
      labelIds,
      sprintId,
    })
  }

  @TasksMoveTool()
  async moveTask(input: MoveTaskToolInput, mcpContext: McpContext) {
    const { slug, task, status, after, before } = input
    const { projectKey, number } = parseTaskKey(task)
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    const projectId = await this.findProjectId(context, userId, projectKey)

    const { id: statusId } = await this.statusesService.findByName(projectId, status)

    const aboveId = await this.findSiblingId(projectId, projectKey, after)

    const belowId = await this.findSiblingId(projectId, projectKey, before)

    return this.tasksMoveService.move(context, userId, projectKey, number, {
      statusId,
      beforeId: aboveId ?? null,
      afterId: belowId ?? null,
    })
  }

  @TasksDeleteTool()
  async deleteTask(input: TaskToolInput, mcpContext: McpContext) {
    const { slug, task } = input
    const { projectKey, number } = parseTaskKey(task)
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug, [
      ...NON_GUEST_ROLES,
    ])

    await this.taskTrashService.trash(context, userId, projectKey, number)
  }

  private async findProjectId(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<string> {
    const { id } = await this.projectAccessService.findForWrite(context, userId, key)

    return id
  }

  private async findStatusId(
    projectId: string,
    name: string | undefined,
  ): Promise<string | undefined> {
    if (name === undefined) return

    const { id } = await this.statusesService.findByName(projectId, name)

    return id
  }

  private async findAssigneeId(
    { workspace }: WorkspaceContext,
    email: string | null | undefined,
  ): Promise<string | null | undefined> {
    if (!email) return email

    return this.workspaceAccessService.resolveMemberIdByEmail(workspace.id, email)
  }

  private async findLabelIds(
    projectId: string,
    names: string[] | undefined,
  ): Promise<string[] | undefined> {
    if (!names) return

    return this.labelsService.findIdsByNames(projectId, names)
  }

  private async findSprintId(
    project: SprintsProject,
    name: string | null | undefined,
  ): Promise<string | null | undefined> {
    if (!name) return name

    const { id } = await this.sprintsLookupService.findAssignableByName(
      project,
      name,
    )

    return id
  }

  private async findSiblingId(
    projectId: string,
    projectKey: string,
    taskKey: string | null | undefined,
  ): Promise<string | null | undefined> {
    if (!taskKey) return taskKey

    const sibling = parseTaskKey(taskKey)

    if (sibling.projectKey !== projectKey) {
      throw new BadRequestException(OTHER_PROJECT_TASK_MESSAGE)
    }

    return this.tasksReadService.findId(projectId, sibling.number)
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
