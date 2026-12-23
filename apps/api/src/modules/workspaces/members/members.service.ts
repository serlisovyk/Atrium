import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  canRemoveMember,
  ERROR_CODE,
  WORKSPACE_MEMBERS_MAX,
  WORKSPACE_ROLE,
  type MembersResponse,
  type WorkspaceRole,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
import { ProjectsService } from '@modules/tracker/projects'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { MembersRepository } from './members.repository'
import { toMember } from './members.utils'
import {
  OWNER_CANNOT_LEAVE_MESSAGE,
  WORKSPACE_MEMBERS_LIMIT_MESSAGE,
} from './members.constants'
import type {
  LockedMembership,
  MemberRemovedPayload,
  MembershipRemoval,
  MembershipWithdrawal,
  MemberWorkspaceRow,
} from './members.types'

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membersRepository: MembersRepository,
    private readonly auditService: AuditService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectsService: ProjectsService,
    private readonly taskTimersService: TaskTimersService,
    private readonly avatarUrlsService: AvatarUrlsService,
  ) {}

  async list({ workspace }: WorkspaceContext): Promise<MembersResponse> {
    const rows = await this.membersRepository.selectOfWorkspace(workspace.id)

    const toAvatarUrl = await this.avatarUrlsService.createLookup(
      rows.map(({ user }) => user.avatarFile),
    )

    const members = rows.map((row) => toMember(row, toAvatarUrl))

    return { members }
  }

  findWorkspacesOf(userId: string): Promise<MemberWorkspaceRow[]> {
    return this.membersRepository.selectWorkspacesOfUser(userId)
  }

  findUserIds(workspaceId: string): Promise<string[]> {
    return this.membersRepository.selectUserIds(workspaceId)
  }

  reserveMembershipsOf(userId: string): Promise<LockedMembership[]> {
    return this.membersRepository.lockOfUser(userId)
  }

  findSharedWorkspaceIds(
    workspaceIds: readonly string[],
    userId: string,
  ): Promise<string[]> {
    return this.membersRepository.selectSharedIds(workspaceIds, userId)
  }

  async promoteToOwner(workspaceId: string, userId: string): Promise<boolean> {
    const member = await this.membersRepository.selectMember(workspaceId, userId)

    if (!member || member.role === WORKSPACE_ROLE.OWNER) return false

    return this.membersRepository.updateRole(
      workspaceId,
      userId,
      member.role,
      WORKSPACE_ROLE.OWNER,
    )
  }

  demoteOwner(workspaceId: string, userId: string): Promise<boolean> {
    return this.membersRepository.updateRole(
      workspaceId,
      userId,
      WORKSPACE_ROLE.OWNER,
      WORKSPACE_ROLE.ADMIN,
    )
  }

  addOwner(workspaceId: string, userId: string): Promise<void> {
    return this.membersRepository.insertOwner(workspaceId, userId)
  }

  async join(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
  ): Promise<boolean> {
    const member = await this.membersRepository.selectMember(workspaceId, userId)

    if (member) return false

    await this.assertUnderLimit(workspaceId)

    return this.membersRepository.insertMember(workspaceId, userId, role)
  }

  async leave({ workspace }: WorkspaceContext, userId: string): Promise<void> {
    const { role } = await this.find(workspace.id, userId)

    if (role === WORKSPACE_ROLE.OWNER) {
      throw new ConflictException({
        message: OWNER_CANNOT_LEAVE_MESSAGE,
        code: ERROR_CODE.OWNER_CANNOT_LEAVE,
      })
    }

    await this.removeMembership({
      type: AUDIT_EVENT_TYPE.MEMBER_LEFT,
      workspaceId: workspace.id,
      userId,
      role,
      actorId: userId,
    })
  }

  removeMember(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
  ): Promise<void> {
    if (userId === actorId) return this.leave(context, actorId)

    return this.remove(context, actorId, userId)
  }

  private async remove(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
  ): Promise<void> {
    const { workspace, role: actorRole } = context

    const { role } = await this.find(workspace.id, userId)

    if (!canRemoveMember(actorRole, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    await this.removeMembership({
      type: AUDIT_EVENT_TYPE.MEMBER_REMOVED,
      workspaceId: workspace.id,
      userId,
      role,
      actorId,
    })
  }

  async withdraw(removal: MembershipRemoval): Promise<MembershipWithdrawal | null> {
    const { type, workspaceId, userId, role, actorId } = removal

    const isDeleted = await this.membersRepository.deleteWithRole(
      workspaceId,
      userId,
      role,
    )

    if (!isDeleted) return null

    const resyncProjectIds = await this.taskCascadeService.clearAssigneeInWorkspace(
      userId,
      workspaceId,
      actorId,
    )

    const closedTimers = await this.taskTimersService.closeOfUserInWorkspace(
      userId,
      workspaceId,
    )

    await this.auditService.record({
      type,
      actorId,
      targetId: userId,
      workspaceId,
    })

    return { workspaceId, userId, actorId, resyncProjectIds, closedTimers }
  }

  async announceWithdrawal(withdrawal: MembershipWithdrawal): Promise<void> {
    const { workspaceId, userId, actorId, resyncProjectIds } = withdrawal

    const projectIds = await this.projectsService.findIds(workspaceId)

    const event: MemberRemovedPayload = {
      workspaceId,
      userId,
      actorId,
      resyncProjectIds,
      projectIds,
    }

    await emitBusEvent(this.eventEmitter, MEMBER_BUS_EVENT.REMOVED, event)

    await this.taskTimersService.announceStops(withdrawal.closedTimers)
  }

  private async removeMembership(removal: MembershipRemoval): Promise<void> {
    const withdrawal = await this.prisma.runTransaction(() => this.withdraw(removal))

    if (!withdrawal) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    await this.announceWithdrawal(withdrawal)
  }

  private async assertUnderLimit(workspaceId: string): Promise<void> {
    const count = await this.membersRepository.countOfWorkspace(workspaceId)

    if (count < WORKSPACE_MEMBERS_MAX) return

    throw new ConflictException({
      message: WORKSPACE_MEMBERS_LIMIT_MESSAGE,
      code: ERROR_CODE.WORKSPACE_MEMBERS_LIMIT,
    })
  }

  async find(workspaceId: string, userId: string) {
    const target = await this.membersRepository.selectMember(workspaceId, userId)

    if (!target) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return target
  }
}
