import { ConflictException, Injectable } from '@nestjs/common'
import {
  createLabelRequestSchema,
  createProjectRequestSchema,
  ERROR_CODE,
  updateTaskRequestSchema,
  type Language,
  type Project,
  type ProjectResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { LabelsService } from '@modules/tracker/labels'
import { StatusesService } from '@modules/tracker/statuses'
import { TasksService } from '@modules/tracker/tasks'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { ProjectsService } from '../projects.service'
import {
  isClosedSampleStatus,
  takeId,
  toFreeSampleKeys,
  toSampleStatusName,
  toSampleTaskRequest,
} from './sample-project.utils'
import {
  SAMPLE_KEYS,
  SAMPLE_KEYS_EXHAUSTED_MESSAGE,
} from './sample-project.constants'
import type {
  SampleContent,
  SampleIds,
  SampleLabelSpec,
  SampleScope,
  SampleTaskSpec,
} from './sample-project.types'
import { SAMPLE_CONTENT } from './sample-project.content'

@Injectable()
export class SampleProjectService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly tasksService: TasksService,
    private readonly usersService: UsersService,
  ) {}

  async create(context: WorkspaceContext, userId: string): Promise<ProjectResponse> {
    const language = await this.usersService.findLanguage(userId)

    const content = SAMPLE_CONTENT[language]

    const taken = await this.projectsService.findKeysIn(
      context.workspace.id,
      SAMPLE_KEYS,
    )

    const { key, id } = await this.createWithFreeKey(
      context,
      userId,
      toFreeSampleKeys(taken),
      content,
    )

    const scope: SampleScope = { context, userId, key }

    const labelIds = await this.addLabels(scope, content.labels)

    const statusIds = await this.findStatusIds(id)

    await this.addTasks(scope, language, statusIds, labelIds, content.tasks)

    return this.projectsService.open(context, userId, key)
  }

  private async createWithFreeKey(
    context: WorkspaceContext,
    userId: string,
    keys: readonly string[],
    { name, description }: SampleContent,
  ): Promise<Project> {
    for (const key of keys) {
      try {
        const { project } = await this.projectsService.create(
          context,
          userId,
          createProjectRequestSchema.parse({ name, key, description }),
        )

        return project
      } catch (error) {
        if (!(error instanceof ConflictException)) throw error
      }
    }

    throw new ConflictException({
      message: SAMPLE_KEYS_EXHAUSTED_MESSAGE,
      code: ERROR_CODE.SAMPLE_KEYS_EXHAUSTED,
    })
  }

  private async findStatusIds(projectId: string): Promise<Map<string, string>> {
    const rows = await this.statusesService.findAll(projectId)

    return new Map(rows.map(({ id, name }) => [name, id]))
  }

  private async addLabels(
    { context, userId, key }: SampleScope,
    labels: readonly SampleLabelSpec[],
  ): Promise<Map<string, string>> {
    const ids = new Map<string, string>()

    for (const spec of labels) {
      const { label } = await this.labelsService.create(
        context,
        userId,
        key,
        createLabelRequestSchema.parse(spec),
      )

      ids.set(label.name, label.id)
    }

    return ids
  }

  private async addTasks(
    scope: SampleScope,
    language: Language,
    statusIds: ReadonlyMap<string, string>,
    labelIds: ReadonlyMap<string, string>,
    tasks: readonly SampleTaskSpec[],
  ): Promise<void> {
    const { context, userId, key } = scope

    const ids: SampleIds = {
      userId,
      language,
      statuses: statusIds,
      labels: labelIds,
      tasks: new Map<string, string>(),
    }

    for (const task of tasks) {
      const { title, status } = task

      const { task: created } = await this.tasksService.create(
        context,
        userId,
        key,
        toSampleTaskRequest(task, ids),
      )

      ids.tasks.set(title, created.id)

      if (isClosedSampleStatus(status)) {
        await this.tasksService.change(
          context,
          userId,
          key,
          created.number,
          updateTaskRequestSchema.parse({
            statusId: takeId(statusIds, toSampleStatusName(language, status)),
          }),
        )
      }
    }
  }
}
