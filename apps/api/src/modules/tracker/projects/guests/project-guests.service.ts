import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  WORKSPACE_ROLE,
  type AddProjectGuestRequest,
  type ProjectGuestResponse,
  type ProjectGuestsResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import {
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
} from '@common/prisma'
import { PROJECT_NOT_FOUND_MESSAGE } from '../projects.constants'
import { toProjectGuest } from './project-guests.utils'
import {
  GUEST_ALREADY_IN_PROJECT_MESSAGE,
  GUEST_NOT_IN_PROJECT_MESSAGE,
  GUEST_PROJECT_SELECT,
  NOT_A_GUEST_MESSAGE,
  PROJECT_GUEST_ORDER,
  PROJECT_GUEST_SELECT,
} from './project-guests.constants'

@Injectable()
export class ProjectGuestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly realtimeService: RealtimeService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly taskTimersService: TaskTimersService,
  ) {}

  async list(
    { workspace }: WorkspaceContext,
    key: string,
  ): Promise<ProjectGuestsResponse> {
    const project = await this.findProject(workspace.id, key)

    const rows = await this.prisma.projectGuest.findMany({
      where: { projectId: project.id },
      select: PROJECT_GUEST_SELECT,
      orderBy: [...PROJECT_GUEST_ORDER],
    })

    return { guests: rows.map(toProjectGuest) }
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

    try {
      const row = await this.prisma.$transaction(async (transaction) => {
        const created = await transaction.projectGuest.create({
          data: { projectId: project.id, membershipId: membership.id },
          select: PROJECT_GUEST_SELECT,
        })

        await this.auditService.record(
          {
            type: AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED,
            actorId,
            targetId: userId,
            workspaceId: workspace.id,
            details: { projectId: project.id, name: project.name, key },
          },
          transaction,
        )

        return created
      })

      return { guest: toProjectGuest(row) }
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

    const removed = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.projectGuest.deleteMany({
        where: {
          projectId: project.id,
          membership: { userId, workspaceId: workspace.id },
        },
      })

      if (count === 0) return null

      const projectIds = await this.taskCascadeService.clearAssignee(
        userId,
        { projectId: project.id },
        actorId,
        transaction,
      )

      const closed = await this.taskTimersService.closeOfUserInProject(
        userId,
        project.id,
        transaction,
      )

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED,
          actorId,
          targetId: userId,
          workspaceId: workspace.id,
          details: { projectId: project.id, name: project.name, key },
        },
        transaction,
      )

      return { resyncIds: projectIds, closed }
    })

    if (!removed) throw new NotFoundException(GUEST_NOT_IN_PROJECT_MESSAGE)

    for (const projectId of removed.resyncIds) {
      this.realtimeService.publishResync(projectId)
    }

    this.realtimeService.revokeProjectAccess([userId], workspace.id, project.id)

    await this.taskTimersService.announceStops(removed.closed)
  }

  async removeFromAll(
    workspaceId: string,
    userId: string,
    client: DbClient<'projectGuest'> = this.prisma,
  ): Promise<void> {
    await client.projectGuest.deleteMany({
      where: { membership: { userId, workspaceId } },
    })
  }

  private async findProject(workspaceId: string, key: string) {
    const project = await this.prisma.project.findFirst({
      where: { workspaceId, key },
      select: GUEST_PROJECT_SELECT,
    })

    if (!project) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    return project
  }
}
