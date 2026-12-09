import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  canChangeMemberRole,
  canRemoveMember,
  ERROR_CODE,
  SOCKET_EVENT,
  WORKSPACE_ROLE,
  type Member,
  type MembersResponse,
  type UpdateMemberRequest,
} from '@atrium/shared'
import { PrismaService, type Prisma } from '@common/prisma'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import { TaskHistoryService } from '@modules/task-history'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces'
import {
  MEMBER_ORDER,
  MEMBER_SELECT,
  OWNER_CANNOT_LEAVE_MESSAGE,
} from './members.constants'
import { toMember } from './members.utils'

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async list({ workspace }: WorkspaceContext): Promise<MembersResponse> {
    const rows = await this.prisma.membership.findMany({
      where: { workspaceId: workspace.id },
      select: MEMBER_SELECT,
      orderBy: [...MEMBER_ORDER],
    })

    const members = rows.map(toMember)

    return { members }
  }

  async changeRole(
    { workspace, role: actorRole }: WorkspaceContext,
    actorId: string,
    userId: string,
    { role }: UpdateMemberRequest,
  ): Promise<Member> {
    const target = await this.find(workspace.id, userId)

    if (!canChangeMemberRole(actorRole, target.role, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const resyncIds = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.membership.updateMany({
        where: { userId, workspaceId: workspace.id, role: target.role },
        data: { role },
      })

      if (count === 0) return null

      if (target.role === WORKSPACE_ROLE.GUEST && role !== WORKSPACE_ROLE.GUEST) {
        await transaction.projectGuest.deleteMany({
          where: { membership: { userId, workspaceId: workspace.id } },
        })
      }

      const projectIds =
        role === WORKSPACE_ROLE.GUEST
          ? await this.clearAssignee(transaction, workspace.id, userId, actorId)
          : []

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
          actorId,
          targetId: userId,
          workspaceId: workspace.id,
          details: { from: target.role, to: role },
        },
        transaction,
      )

      return projectIds
    })

    if (!resyncIds) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    this.publishRemoval(resyncIds)

    if (role === WORKSPACE_ROLE.GUEST && target.role !== WORKSPACE_ROLE.GUEST) {
      await this.revokeAccess(workspace.id, userId)
    }

    return toMember({ ...target, role })
  }

  async remove(
    { workspace, role: actorRole }: WorkspaceContext,
    actorId: string,
    userId: string,
  ): Promise<void> {
    const target = await this.find(workspace.id, userId)

    if (userId === actorId) {
      if (target.role === WORKSPACE_ROLE.OWNER) {
        throw new ConflictException({
          message: OWNER_CANNOT_LEAVE_MESSAGE,
          code: ERROR_CODE.OWNER_CANNOT_LEAVE,
        })
      }
    } else if (!canRemoveMember(actorRole, target.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const type =
      userId === actorId
        ? AUDIT_EVENT_TYPE.MEMBER_LEFT
        : AUDIT_EVENT_TYPE.MEMBER_REMOVED

    const resyncIds = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.membership.deleteMany({
        where: { userId, workspaceId: workspace.id, role: target.role },
      })

      if (count === 0) return null

      const projectIds = await this.clearAssignee(
        transaction,
        workspace.id,
        userId,
        actorId,
      )

      await this.auditService.record(
        { type, actorId, targetId: userId, workspaceId: workspace.id },
        transaction,
      )

      return projectIds
    })

    if (!resyncIds) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    this.publishRemoval(resyncIds)
    await this.revokeAccess(workspace.id, userId)
  }

  private publishRemoval(projectIds: readonly string[]): void {
    for (const projectId of projectIds) {
      this.realtimeService.publishToProject(projectId, SOCKET_EVENT.PROJECT_RESYNC, {
        projectId,
      })
    }
  }

  private async revokeAccess(workspaceId: string, userId: string): Promise<void> {
    const projects = await this.prisma.project.findMany({
      where: { workspaceId },
      select: { id: true },
    })

    this.realtimeService.revokeWorkspaceAccess(
      [userId],
      workspaceId,
      projects.map(({ id }) => id),
    )
  }

  private clearAssignee(
    transaction: Pick<Prisma.TransactionClient, 'task' | 'taskEvent'>,
    workspaceId: string,
    userId: string,
    actorId: string,
  ): Promise<string[]> {
    return this.taskHistoryService.clearAssignee(
      userId,
      { project: { workspaceId } },
      actorId,
      transaction,
    )
  }

  private async find(workspaceId: string, userId: string) {
    const target = await this.prisma.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBER_SELECT,
    })

    if (!target) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return target
  }
}
