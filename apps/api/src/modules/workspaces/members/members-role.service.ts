import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  canChangeMemberRole,
  WORKSPACE_ROLE,
  type MemberResponse,
  type UpdateMemberRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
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
import { MembersService } from './members.service'
import { MembersRepository } from './members.repository'
import { toMember } from './members.utils'
import type { MemberRoleChangedPayload } from './members.types'

@Injectable()
export class MembersRoleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membersRepository: MembersRepository,
    private readonly membersService: MembersService,
    private readonly auditService: AuditService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectsService: ProjectsService,
    private readonly projectGuestsService: ProjectGuestsService,
    private readonly taskTimersService: TaskTimersService,
    private readonly avatarUrlsService: AvatarUrlsService,
  ) {}

  async changeRole(
    context: WorkspaceContext,
    actorId: string,
    userId: string,
    { role }: UpdateMemberRequest,
  ): Promise<MemberResponse> {
    const { workspace, role: actorRole } = context

    const target = await this.membersService.find(workspace.id, userId)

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

    const toAvatarUrl = await this.avatarUrlsService.createLookup([
      target.user.avatarFile,
    ])

    const member = toMember({ ...target, role }, toAvatarUrl)

    return { member }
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

    return this.taskCascadeService.clearAssigneeInWorkspace(
      userId,
      workspaceId,
      actorId,
    )
  }
}
