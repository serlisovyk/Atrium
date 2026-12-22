import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  PROJECT_GUESTS_MAX,
  WORKSPACE_ROLE,
  type AddProjectGuestRequest,
  type ProjectGuestResponse,
  type ProjectGuestsResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { AvatarUrlsService, type ToAvatarUrl } from '@modules/platform/files/avatars'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import {
  PROJECT_GUEST_BUS_EVENT,
  PROJECT_NOT_FOUND_MESSAGE,
} from '@shared/constants'
import { ProjectsRepository } from '../projects.repository'
import { toProjectGuest } from './project-guests.utils'
import {
  GUEST_ALREADY_IN_PROJECT_MESSAGE,
  GUEST_NOT_IN_PROJECT_MESSAGE,
  NOT_A_GUEST_MESSAGE,
  PROJECT_GUESTS_LIMIT_MESSAGE,
} from './project-guests.constants'
import type {
  ProjectGuestAddedPayload,
  ProjectGuestRemovedPayload,
  ProjectGuestRow,
} from './project-guests.types'

@Injectable()
export class ProjectGuestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsRepository: ProjectsRepository,
    private readonly auditService: AuditService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly taskTimersService: TaskTimersService,
    private readonly avatarUrlsService: AvatarUrlsService,
  ) {}

  async list(
    { workspace }: WorkspaceContext,
    key: string,
  ): Promise<ProjectGuestsResponse> {
    const project = await this.findProject(workspace.id, key)

    const rows = await this.projectsRepository.selectGuestsOfProject(project.id)

    const toAvatarUrl = await this.createAvatarLookup(rows)

    return { guests: rows.map((row) => toProjectGuest(row, toAvatarUrl)) }
  }

  async add(
    { workspace }: WorkspaceContext,
    actorId: string,
    key: string,
    { userId }: AddProjectGuestRequest,
  ): Promise<ProjectGuestResponse> {
    const project = await this.findProject(workspace.id, key)

    const membership = await this.workspaceAccessService.findMember(
      userId,
      workspace.id,
    )

    if (!membership) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    if (membership.role !== WORKSPACE_ROLE.GUEST) {
      throw new UnprocessableEntityException({
        message: NOT_A_GUEST_MESSAGE,
        code: ERROR_CODE.NOT_A_GUEST,
      })
    }

    await this.assertUnderLimit(project.id)

    try {
      const row = await this.prisma.runTransaction(async () => {
        const created = await this.projectsRepository.insertGuest(
          project.id,
          membership.id,
        )

        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED,
          actorId,
          targetId: userId,
          workspaceId: workspace.id,
          details: { projectId: project.id, name: project.name, key },
        })

        return created
      })

      const event: ProjectGuestAddedPayload = {
        workspaceId: workspace.id,
        projectId: project.id,
        userId,
        actorId,
        addedAt: row.createdAt.toISOString(),
      }

      await emitBusEvent(this.eventEmitter, PROJECT_GUEST_BUS_EVENT.ADDED, event)

      const toAvatarUrl = await this.createAvatarLookup([row])

      return { guest: toProjectGuest(row, toAvatarUrl) }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException(GUEST_ALREADY_IN_PROJECT_MESSAGE)
    }
  }

  async remove(
    { workspace }: WorkspaceContext,
    actorId: string,
    key: string,
    userId: string,
  ): Promise<void> {
    const project = await this.findProject(workspace.id, key)

    const removed = await this.prisma.runTransaction(async () => {
      const isDeleted = await this.projectsRepository.deleteGuestOfUser(
        project.id,
        workspace.id,
        userId,
      )

      if (!isDeleted) return null

      const projectIds = await this.taskCascadeService.clearAssigneeInProject(
        userId,
        project.id,
        actorId,
      )

      const closed = await this.taskTimersService.closeOfUserInProject(
        userId,
        project.id,
      )

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED,
        actorId,
        targetId: userId,
        workspaceId: workspace.id,
        details: { projectId: project.id, name: project.name, key },
      })

      return { resyncIds: projectIds, closed }
    })

    if (!removed) throw new NotFoundException(GUEST_NOT_IN_PROJECT_MESSAGE)

    const event: ProjectGuestRemovedPayload = {
      workspaceId: workspace.id,
      projectId: project.id,
      userId,
      resyncProjectIds: removed.resyncIds,
    }

    await emitBusEvent(this.eventEmitter, PROJECT_GUEST_BUS_EVENT.REMOVED, event)

    await this.taskTimersService.announceStops(removed.closed)
  }

  removeFromAll(workspaceId: string, userId: string): Promise<void> {
    return this.projectsRepository.deleteGuestsOfUserInWorkspace(workspaceId, userId)
  }

  private createAvatarLookup(
    rows: readonly ProjectGuestRow[],
  ): Promise<ToAvatarUrl> {
    return this.avatarUrlsService.createLookup(
      rows.map(({ membership }) => membership.user.avatarFile),
    )
  }

  private async assertUnderLimit(projectId: string): Promise<void> {
    const count = await this.projectsRepository.countGuestsOfProject(projectId)

    if (count < PROJECT_GUESTS_MAX) return

    throw new ConflictException({
      message: PROJECT_GUESTS_LIMIT_MESSAGE,
      code: ERROR_CODE.PROJECT_GUESTS_LIMIT,
    })
  }

  private async findProject(workspaceId: string, key: string) {
    const project = await this.projectsRepository.selectRefByKey(workspaceId, key)

    if (!project) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    return project
  }
}
