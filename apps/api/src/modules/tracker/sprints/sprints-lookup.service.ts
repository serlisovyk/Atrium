import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { filterByName } from '@shared/utils'
import { SprintsService } from './sprints.service'
import { SprintsRepository } from './sprints.repository'
import {
  getAmbiguousSprintMessage,
  getFinishedSprintMessage,
  getUnknownSprintMessage,
  isActiveSprintName,
  isOpenSprint,
} from './sprints.utils'
import { NO_ACTIVE_SPRINT_MESSAGE } from './sprints.constants'
import type { SprintRow, SprintsProject } from './sprints.types'

@Injectable()
export class SprintsLookupService {
  constructor(
    private readonly sprintsService: SprintsService,
    private readonly sprintsRepository: SprintsRepository,
  ) {}

  async findAssignableByName(
    project: SprintsProject,
    name: string,
  ): Promise<SprintRow> {
    this.sprintsService.assertEnabled(project.sprintsEnabled)

    if (isActiveSprintName(name)) return this.findRunning(project.id)

    const rows = await this.sprintsRepository.selectOfProject(project.id)

    const namesakes = filterByName(rows, name)

    const [sprint, duplicate] = namesakes.filter(isOpenSprint)

    if (duplicate) throw new ConflictException(getAmbiguousSprintMessage(name))

    if (sprint) return sprint

    if (namesakes.length > 0) {
      throw new BadRequestException(getFinishedSprintMessage(name))
    }

    throw new NotFoundException(getUnknownSprintMessage(name))
  }

  private async findRunning(projectId: string): Promise<SprintRow> {
    const sprint = await this.sprintsRepository.selectActive(projectId)

    if (sprint) return sprint

    throw new NotFoundException(NO_ACTIVE_SPRINT_MESSAGE)
  }
}
