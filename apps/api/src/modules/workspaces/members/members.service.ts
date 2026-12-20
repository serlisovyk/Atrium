import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  canChangeMemberRole,
  canRemoveMember,
  ERROR_CODE,
  WORKSPACE_MEMBERS_MAX,
  WORKSPACE_ROLE,
  type MemberResponse,
  type MembersResponse,
  type UpdateMemberRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import { TaskTimersService, type ClosedTimer } from '@modules/tracker/task-timers'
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
  MemberRemovedPayload,
  MemberRoleChangedPayload,
  MembershipRemoval,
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
    private readonly projectGuestsService: ProjectGuestsService,
    private readonly taskTimersService: TaskTimersService,
  ) {}

  async list({ workspace }: WorkspaceContext): Promise<MembersResponse> {
    const rows = await this.membersRepository.selectOfWorkspace(workspace.id)

    const members = rows.map(toMember)

    return { members }
  }

  findWorkspacesOf(userId: string): Promise<MemberWorkspaceRow[]> {
    return this.membersRepository.selectWorkspacesOfUser(userId)
  }

  findUserIds(workspaceId: string): Promise<string[]> {
    return this.membersRepository.selectUserIds(workspaceId)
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

  async changeRole(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
    { role }: UpdateMemberRequest,
  ): Promise<MemberResponse> {
    const { workspace, role: actorRole } = context

    const target = await this.find(workspace.id, userId)

    if (!canChangeMemberRole(actorRole, target.role, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const isBecomingGuest =
      role === WORKSPACE_ROLE.GUEST && target.role !== WORKSPACE_ROLE.GUEST

    const isLeavingGuest =
      target.role === WORKSPACE_ROLE.GUEST && role !== WORKSPACE_ROLE.GUEST

    const effects = await this.prisma.runTransaction(async () => {
      const isChanged = await this.membersRepository.updateRole(
        workspace.id,
        userId,
        target.role,
        role,
      )

      if (!isChanged) return null

      if (isLeavingGuest) {
        await this.projectGuestsService.removeFromAll(workspace.id, userId)
      }

      const projectIds = await this.clearGuestAssignee(
        role,
        workspace.id,
        userId,
        actorId,
      )

      const closedTimers = await this.closeGuestTimers(
        isBecomingGuest,
        workspace.id,
        userId,
      )

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
        actorId,
        targetId: userId,
        workspaceId: workspace.id,
        details: { from: target.role, to: role },
      })

      return { resyncIds: projectIds, closedTimers }
    })

    if (!effects) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    const projectIds = await this.projectsService.findIds(workspace.id)

    const event: MemberRoleChangedPayload = {
      workspaceId: workspace.id,
      userId,
      resyncProjectIds: effects.resyncIds,
      isAccessRevoked: isBecomingGuest,
      projectIds,
    }

    await emitBusEvent(this.eventEmitter, MEMBER_BUS_EVENT.ROLE_CHANGED, event)

    await this.taskTimersService.announceStops(effects.closedTimers)

    const member = toMember({ ...target, role })

    return { member }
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

  private async removeMembership(removal: MembershipRemoval): Promise<void> {
    const { type, workspaceId, userId, role, actorId } = removal

    const effects = await this.prisma.runTransaction(async () => {
      const isDeleted = await this.membersRepository.deleteWithRole(
        workspaceId,
        userId,
        role,
      )

      if (!isDeleted) return null

      const projectIds = await this.clearAssignee(workspaceId, userId, actorId)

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

      return { resyncIds: projectIds, closedTimers }
    })

    if (!effects) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    const projectIds = await this.projectsService.findIds(workspaceId)

    const event: MemberRemovedPayload = {
      workspaceId,
      userId,
      actorId,
      resyncProjectIds: effects.resyncIds,
      projectIds,
    }

    await emitBusEvent(this.eventEmitter, MEMBER_BUS_EVENT.REMOVED, event)

    await this.taskTimersService.announceStops(effects.closedTimers)
  }

  private async assertUnderLimit(workspaceId: string): Promise<void> {
    const count = await this.membersRepository.countOfWorkspace(workspaceId)

    if (count < WORKSPACE_MEMBERS_MAX) return

    throw new ConflictException({
      message: WORKSPACE_MEMBERS_LIMIT_MESSAGE,
      code: ERROR_CODE.WORKSPACE_MEMBERS_LIMIT,
    })
  }

  private async closeGuestTimers(
    isBecomingGuest: boolean,
    workspaceId: string,
    userId: string,
  ): Promise<ClosedTimer[]> {
    if (!isBecomingGuest) return []

    return this.taskTimersService.closeOfUserInWorkspace(userId, workspaceId)
  }

  private async clearGuestAssignee(
    role: WorkspaceRole,
    workspaceId: string,
    userId: string,
    actorId: string,
  ): Promise<string[]> {
    if (role !== WORKSPACE_ROLE.GUEST) return []

    return this.clearAssignee(workspaceId, userId, actorId)
  }

  private clearAssignee(
    workspaceId: string,
    userId: string,
    actorId: string,
  ): Promise<string[]> {
    return this.taskCascadeService.clearAssigneeInWorkspace(
      userId,
      workspaceId,
      actorId,
    )
  }

  private async find(workspaceId: string, userId: string) {
    const target = await this.membersRepository.selectMember(workspaceId, userId)

    if (!target) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return target
  }
}
