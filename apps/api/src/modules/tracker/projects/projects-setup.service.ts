import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  PROJECTS_PER_WORKSPACE_MAX,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { LabelsService } from '@modules/tracker/labels'
import { StatusesService } from '@modules/tracker/statuses'
import { ProjectsRepository } from './projects.repository'
import {
  PROJECTS_LIMIT_MESSAGE,
  STATUS_SOURCE_NOT_FOUND_MESSAGE,
} from './projects.constants'

@Injectable()
export class ProjectsSetupService {
  constructor(
    private readonly projectsRepository: ProjectsRepository,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly usersService: UsersService,
  ) {}

  async assertUnderLimit(workspaceId: string): Promise<void> {
    const count = await this.projectsRepository.countOfWorkspace(workspaceId)

    if (count < PROJECTS_PER_WORKSPACE_MAX) return

    throw new ConflictException({
      message: PROJECTS_LIMIT_MESSAGE,
      code: ERROR_CODE.PROJECTS_LIMIT,
    })
  }

  async findSourceProjectId(
    workspaceId: string,
    copyStatusesFrom: string | undefined,
  ): Promise<string | null> {
    if (!copyStatusesFrom) return null

    const source = await this.projectsRepository.selectRefByKey(
      workspaceId,
      copyStatusesFrom,
    )

    if (source) return source.id

    throw new BadRequestException({
      message: STATUS_SOURCE_NOT_FOUND_MESSAGE,
      details: { copyStatusesFrom: FIELD_ERROR_CODE.INVALID },
    })
  }

  async seed(
    projectId: string,
    sourceProjectId: string | null,
    authorId: string,
  ): Promise<void> {
    if (!sourceProjectId) {
      const language = await this.usersService.findLanguage(authorId)

      await this.statusesService.createDefaults(projectId, language)

      return
    }

    await this.statusesService.copy(sourceProjectId, projectId)

    await this.labelsService.copy(sourceProjectId, projectId)
  }
}
