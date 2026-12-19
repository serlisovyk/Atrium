import { Injectable } from '@nestjs/common'
import { TASK_EVENT_TYPE, type StatusCategory } from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import { isClosedCategory } from '../tasks-closed.utils'
import { TaskHistoryService } from '../history'
import { TaskCascadeRepository } from './task-cascade.repository'
import type { StatusRef } from './task-cascade.types'

@Injectable()
export class TaskCascadeService {
  constructor(
    private readonly taskCascadeRepository: TaskCascadeRepository,
    private readonly taskHistoryService: TaskHistoryService,
  ) {}

  findIdsInStatus(statusId: string): Promise<string[]> {
    return this.taskCascadeRepository.selectIdsInStatus(statusId)
  }

  hasTrashedInStatus(statusId: string): Promise<boolean> {
    return this.taskCascadeRepository.existsTrashedInStatus(statusId)
  }

  async moveToStatus(
    taskIds: readonly string[],
    source: StatusRef,
    target: StatusRef,
    actorId: string,
  ): Promise<void> {
    await this.taskCascadeRepository.updateStatusIncludingTrashed(
      source.id,
      target.id,
    )

    await this.syncClosedAt(target.id, target.category)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.STATUS_CHANGED,
        before: { statusId: source.id, category: source.category },
        after: { statusId: target.id, category: target.category },
      })),
    )
  }

  async syncClosedAt(statusId: string, category: StatusCategory): Promise<void> {
    if (isClosedCategory(category)) {
      await this.taskCascadeRepository.updateClosedAtInStatusIncludingTrashed(
        statusId,
        new Date(),
      )

      return
    }

    await this.taskCascadeRepository.updateClosedAtToNullInStatusIncludingTrashed(
      statusId,
    )
  }

  async sumPoints(sprintId: string): Promise<number> {
    const tasks = await this.taskCascadeRepository.selectRootPointsInSprint(sprintId)

    const total = tasks.reduce((sum, { points }) => sum + (points ?? 0), 0)

    return total
  }

  async sumDonePoints(sprintId: string): Promise<number> {
    const tasks =
      await this.taskCascadeRepository.selectDoneRootPointsInSprint(sprintId)

    const total = tasks.reduce((sum, { points }) => sum + (points ?? 0), 0)

    return total
  }

  async moveOpenTasks(
    sprintId: string,
    targetSprintId: string | null,
    actorId: string,
  ): Promise<number> {
    const parentIds =
      await this.taskCascadeRepository.selectOpenRootIdsInSprint(sprintId)

    if (parentIds.length === 0) return 0

    const subtaskIds = await this.taskCascadeRepository.selectSubtaskIdsInSprint(
      sprintId,
      parentIds,
    )

    const taskIds = [...parentIds, ...subtaskIds]

    await this.taskCascadeRepository.updateSprint(taskIds, targetSprintId)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId },
        after: { sprintId: targetSprintId },
      })),
    )

    return taskIds.length
  }

  async setSubtasksSprint(
    parentId: string,
    sprintId: string | null,
    actorId: string,
  ): Promise<number> {
    const subtasks = await this.taskCascadeRepository.selectSubtasks(parentId)

    const changed = subtasks.filter((subtask) => subtask.sprintId !== sprintId)

    if (changed.length === 0) return 0

    await this.taskCascadeRepository.updateSprint(
      changed.map(({ id }) => id),
      sprintId,
    )

    await this.taskHistoryService.record(
      changed.map((subtask) => ({
        taskId: subtask.id,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId: subtask.sprintId },
        after: { sprintId },
      })),
    )

    return changed.length
  }

  async clearSprint(sprintId: string, actorId: string): Promise<number> {
    const taskIds = await this.taskCascadeRepository.selectIdsInSprint(sprintId)

    if (taskIds.length === 0) return 0

    await this.taskCascadeRepository.updateSprintToNull(sprintId)

    await this.taskHistoryService.record(
      taskIds.map((taskId) => ({
        taskId,
        actorId,
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId },
        after: { sprintId: null },
      })),
    )

    return taskIds.length
  }

  async clearAssignee(
    userId: string,
    scope: Prisma.TaskWhereInput,
    actorId: string,
  ): Promise<string[]> {
    const tasks = await this.taskCascadeRepository.selectAssignedIncludingTrashed(
      userId,
      scope,
    )

    if (tasks.length === 0) return []

    await this.taskCascadeRepository.updateAssigneeToNull(tasks.map(({ id }) => id))

    await this.taskHistoryService.record(
      tasks.map(({ id }) => ({
        taskId: id,
        actorId,
        type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
        before: { assigneeId: userId },
        after: { assigneeId: null },
      })),
    )

    return [...new Set(tasks.map(({ projectId }) => projectId))]
  }
}
