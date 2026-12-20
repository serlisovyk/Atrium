import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { ERROR_CODE } from '@atrium/shared'
import { isWorkspaceEditor, type WorkspaceContext } from '@modules/workspaces/access'
import { PROJECT_NOT_FOUND_MESSAGE } from '@shared/constants'
import { PROJECT_ARCHIVED_MESSAGE } from '../projects.constants'
import type { ProjectRow } from '../projects.types'
import { ProjectAccessRepository } from './project-access.repository'

@Injectable()
export class ProjectAccessService {
  constructor(private readonly projectAccessRepository: ProjectAccessRepository) {}

  async findVisible(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    const row = await this.projectAccessRepository.selectVisibleByKey(
      context,
      userId,
      key,
    )

    if (!row) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    return row
  }

  async findVisibleToEditor(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    if (!isWorkspaceEditor(context.role)) {
      throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)
    }

    return this.findVisible(context, userId, key)
  }

  async findForWrite(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    const row = await this.findVisible(context, userId, key)

    if (row.archivedAt) {
      throw new ConflictException({
        message: PROJECT_ARCHIVED_MESSAGE,
        code: ERROR_CODE.PROJECT_ARCHIVED,
      })
    }

    return row
  }

  async assertActive(projectId: string): Promise<void> {
    const row = await this.projectAccessRepository.selectArchivedAt(projectId)

    if (!row) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    if (!row.archivedAt) return

    throw new ConflictException({
      message: PROJECT_ARCHIVED_MESSAGE,
      code: ERROR_CODE.PROJECT_ARCHIVED,
    })
  }

  findVisibleActive(
    context: WorkspaceContext,
    userId: string,
  ): Promise<ProjectRow[]> {
    return this.projectAccessRepository.selectVisibleActive(context, userId)
  }

  canSee(userId: string, projectId: string): Promise<boolean> {
    return this.projectAccessRepository.existsVisibleToUser(userId, projectId)
  }
}
