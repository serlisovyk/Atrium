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
  WORKSPACE_ROLE,
  type Member,
  type MembersResponse,
  type UpdateMemberRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import { TaskTimersService, type ClosedTimer } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { PrismaService, type DbClient } from '@common/prisma'
import { toMember } from './members.utils'
import {
  MEMBER_ORDER,
  MEMBER_SELECT,
  MEMBER_WORKSPACE_SELECT,
  OWNER_CANNOT_LEAVE_MESSAGE,
} from './members.constants'
import type { MembershipRemoval, MemberWorkspaceRow } from './members.types'

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly realtimeService: RealtimeService,
    private readonly projectsService: ProjectsService,
    private readonly projectGuestsService: ProjectGuestsService,
    private readonly taskTimersService: TaskTimersService,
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

  findWorkspacesOf(userId: string): Promise<MemberWorkspaceRow[]> {
    return this.prisma.membership.findMany({
      where: { userId },
      select: MEMBER_WORKSPACE_SELECT,
      orderBy: { createdAt: 'asc' },
    })
  }

  async findUserIds(
    workspaceId: string,
    client: DbClient<'membership'> = this.prisma,
  ): Promise<string[]> {
    const members = await client.membership.findMany({
      where: { workspaceId },
      select: { userId: true },
    })

    return members.map(({ userId }) => userId)
  }

  async promoteToOwner(
    workspaceId: string,
    userId: string,
    client: DbClient<'membership'> = this.prisma,
  ): Promise<boolean> {
    const { count } = await client.membership.updateMany({
      where: { userId, workspaceId, role: { not: WORKSPACE_ROLE.OWNER } },
      data: { role: WORKSPACE_ROLE.OWNER },
    })

    return count > 0
  }

  async demoteOwner(
    workspaceId: string,
    userId: string,
    client: DbClient<'membership'> = this.prisma,
  ): Promise<boolean> {
    const { count } = await client.membership.updateMany({
      where: { userId, workspaceId, role: WORKSPACE_ROLE.OWNER },
      data: { role: WORKSPACE_ROLE.ADMIN },
    })

    return count > 0
  }

  async addOwner(
    workspaceId: string,
    userId: string,
    client: DbClient<'membership'> = this.prisma,
  ): Promise<void> {
    await client.membership.create({
      data: { userId, workspaceId, role: WORKSPACE_ROLE.OWNER },
    })
  }

  async join(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
    client: DbClient<'membership'> = this.prisma,
  ): Promise<boolean> {
    const { count } = await client.membership.createMany({
      data: [{ userId, workspaceId, role }],
      skipDuplicates: true,
    })

    return count > 0
  }

  async changeRole(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
    { role }: UpdateMemberRequest,
  ): Promise<Member> {
    const { workspace, role: actorRole } = context

    const target = await this.find(workspace.id, userId)

    if (!canChangeMemberRole(actorRole, target.role, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const becomesGuest =
      role === WORKSPACE_ROLE.GUEST && target.role !== WORKSPACE_ROLE.GUEST

    const changed = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.membership.updateMany({
        where: { userId, workspaceId: workspace.id, role: target.role },
        data: { role },
      })

      if (count === 0) return null

      if (target.role === WORKSPACE_ROLE.GUEST && role !== WORKSPACE_ROLE.GUEST) {
        await this.projectGuestsService.removeFromAll(
          workspace.id,
          userId,
          transaction,
        )
      }

      const projectIds = await this.clearGuestAssignee(
        transaction,
        role,
        workspace.id,
        userId,
        actorId,
      )

      const closed = await this.closeGuestTimers(
        becomesGuest,
        workspace.id,
        userId,
        transaction,
      )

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

      return { resyncIds: projectIds, closed }
    })

    if (!changed) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    for (const projectId of changed.resyncIds) {
      this.realtimeService.publishResync(projectId)
    }

    if (becomesGuest) {
      await this.revokeAccess(workspace.id, userId)
    }

    await this.taskTimersService.announceStops(changed.closed)

    return toMember({ ...target, role })
  }

  async leave({ workspace }: WorkspaceContext, userId: string): Promise<void> {
    const { role } = await this.find(workspace.id, userId)

    if (role === WORKSPACE_ROLE.OWNER) {
      throw new ConflictException({
        message: OWNER_CANNOT_LEAVE_MESSAGE,
        code: ERROR_CODE.OWNER_CANNOT_LEAVE,
      })
    }

    await this.deleteMembership({
      type: AUDIT_EVENT_TYPE.MEMBER_LEFT,
      workspaceId: workspace.id,
      userId,
      role,
      actorId: userId,
    })
  }

  async remove(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
  ): Promise<void> {
    const { workspace, role: actorRole } = context

    const { role } = await this.find(workspace.id, userId)

    if (!canRemoveMember(actorRole, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    await this.deleteMembership({
      type: AUDIT_EVENT_TYPE.MEMBER_REMOVED,
      workspaceId: workspace.id,
      userId,
      role,
      actorId,
    })
  }

  private async deleteMembership(removal: MembershipRemoval): Promise<void> {
    const { type, workspaceId, userId, role, actorId } = removal

    const removed = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.membership.deleteMany({
        where: { userId, workspaceId, role },
      })

      if (count === 0) return null

      const projectIds = await this.clearAssignee(
        transaction,
        workspaceId,
        userId,
        actorId,
      )

      const closed = await this.taskTimersService.closeOfUserInWorkspace(
        userId,
        workspaceId,
        transaction,
      )

      await this.auditService.record(
        { type, actorId, targetId: userId, workspaceId },
        transaction,
      )

      return { resyncIds: projectIds, closed }
    })

    if (!removed) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    for (const projectId of removed.resyncIds) {
      this.realtimeService.publishResync(projectId)
    }

    await this.revokeAccess(workspaceId, userId)

    await this.taskTimersService.announceStops(removed.closed)
  }

  private async closeGuestTimers(
    becomesGuest: boolean,
    workspaceId: string,
    userId: string,
    transaction: DbClient<'taskTimer' | 'timeEntry'>,
  ): Promise<ClosedTimer[]> {
    if (!becomesGuest) return []

    return this.taskTimersService.closeOfUserInWorkspace(
      userId,
      workspaceId,
      transaction,
    )
  }

  private async revokeAccess(workspaceId: string, userId: string): Promise<void> {
    const projectIds = await this.projectsService.findIds(workspaceId)

    this.realtimeService.revokeWorkspaceAccess([userId], workspaceId, projectIds)
  }

  private async clearGuestAssignee(
    transaction: DbClient<'task' | 'taskEvent'>,
    role: WorkspaceRole,
    workspaceId: string,
    userId: string,
    actorId: string,
  ): Promise<string[]> {
    if (role !== WORKSPACE_ROLE.GUEST) return []

    return this.clearAssignee(transaction, workspaceId, userId, actorId)
  }

  private clearAssignee(
    transaction: DbClient<'task' | 'taskEvent'>,
    workspaceId: string,
    userId: string,
    actorId: string,
  ): Promise<string[]> {
    return this.taskCascadeService.clearAssignee(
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
