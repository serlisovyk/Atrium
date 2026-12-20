import { Injectable, NotFoundException } from '@nestjs/common'
import type { SavedQuery, SavedResponse } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SavedRepository } from './saved.repository'
import { toSavedItem } from './saved.utils'
import {
  SAVED_PROJECT_NOT_FOUND_MESSAGE,
  SAVED_TASK_NOT_FOUND_MESSAGE,
} from './saved.constants'

@Injectable()
export class SavedService {
  constructor(
    private readonly savedRepository: SavedRepository,
    private readonly projectAccessService: ProjectAccessService,
  ) {}

  async list(userId: string, query: SavedQuery): Promise<SavedResponse> {
    const { kind, page, pageSize } = query

    const [rows, total] = await Promise.all([
      this.savedRepository.selectPageOfUser(userId, kind, page, pageSize),
      this.savedRepository.countOfUser(userId, kind),
    ])

    const items = rows.flatMap((row) => toSavedItem(row) ?? [])

    return {
      items,
      total,
      page,
      pageSize,
    }
  }

  async saveTask(userId: string, taskId: string): Promise<void> {
    const task = await this.savedRepository.selectActiveTaskProject(taskId)

    if (!task) throw new NotFoundException(SAVED_TASK_NOT_FOUND_MESSAGE)

    await this.assertCanSee(userId, task.projectId, SAVED_TASK_NOT_FOUND_MESSAGE)

    await this.savedRepository.insertTask(userId, taskId)
  }

  async saveProject(userId: string, projectId: string): Promise<void> {
    await this.assertCanSee(userId, projectId, SAVED_PROJECT_NOT_FOUND_MESSAGE)

    await this.savedRepository.insertProject(userId, projectId)
  }

  removeTask(userId: string, taskId: string): Promise<void> {
    return this.savedRepository.deleteTask(userId, taskId)
  }

  removeProject(userId: string, projectId: string): Promise<void> {
    return this.savedRepository.deleteProject(userId, projectId)
  }

  async findSavedTaskIds(
    userId: string,
    taskIds: readonly string[],
  ): Promise<ReadonlySet<string>> {
    if (taskIds.length === 0) return new Set()

    const refs = await this.savedRepository.selectTaskRefs(userId, taskIds)

    return new Set(refs.flatMap(({ taskId }) => taskId ?? []))
  }

  async findSavedProjectIds(
    userId: string,
    projectIds: readonly string[],
  ): Promise<ReadonlySet<string>> {
    if (projectIds.length === 0) return new Set()

    const refs = await this.savedRepository.selectProjectRefs(userId, projectIds)

    return new Set(refs.flatMap(({ projectId }) => projectId ?? []))
  }

  removeOfMember(userId: string, workspaceId: string): Promise<void> {
    return this.savedRepository.deleteOfMember(userId, workspaceId)
  }

  removeOfProjects(userId: string, projectIds: string[]): Promise<void> {
    return this.savedRepository.deleteOfProjects(userId, projectIds)
  }

  removeOfGuest(userId: string, projectId: string): Promise<void> {
    return this.savedRepository.deleteOfGuest(userId, projectId)
  }

  private async assertCanSee(
    userId: string,
    projectId: string,
    message: string,
  ): Promise<void> {
    const canSee = await this.projectAccessService.canSee(userId, projectId)

    if (!canSee) throw new NotFoundException(message)
  }
}
