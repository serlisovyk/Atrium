import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { ERROR_CODE } from '@atrium/shared'
import { TASK_NOT_FOUND_MESSAGE } from '@shared/constants'
import { TasksReadService } from './tasks-read.service'
import { TasksRepository } from './tasks.repository'
import { TASK_EDIT_CONFLICT_MESSAGE } from './tasks.constants'

@Injectable()
export class TasksEditConflictService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async claim(
    key: string,
    userId: string,
    projectId: string,
    taskId: string,
    expectedUpdatedAt: string,
  ): Promise<void> {
    const isClaimed = await this.tasksRepository.updateIfCurrent(
      taskId,
      projectId,
      new Date(expectedUpdatedAt),
    )

    if (isClaimed) return

    const current = await this.tasksReadService.presentInProject(
      key,
      projectId,
      taskId,
    )

    if (!current) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    const task = await this.tasksReadService.markForCaller(userId, current)

    throw new ConflictException({
      message: TASK_EDIT_CONFLICT_MESSAGE,
      code: ERROR_CODE.TASK_EDIT_CONFLICT,
      details: { task },
    })
  }
}
