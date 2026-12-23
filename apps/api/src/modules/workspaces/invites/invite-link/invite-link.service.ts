import { Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  type AcceptInviteResponse,
  type InvitePreviewResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { MembersService } from '@modules/workspaces/members'
import { emitBusEvent } from '@common/events'
import { isForeignKeyError, PrismaService } from '@common/prisma'
import { INVITE_BUS_EVENT } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { InvitesRepository } from '../invites.repository'
import { toInvitePreview, toMemberInvitePreview } from '../invites.utils'
import { INVITE_LINK_INVALID_MESSAGE } from '../invites.constants'
import type { InviteAcceptedPayload, InviteLinkRow } from '../invites.types'

@Injectable()
export class InviteLinkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invitesRepository: InvitesRepository,
    private readonly auditService: AuditService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly membersService: MembersService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async preview(token: string, userId?: string): Promise<InvitePreviewResponse> {
    const memberPreview = await this.findMemberPreview(token, userId)

    if (memberPreview) return memberPreview

    const invite = await this.invitesRepository.selectActivePreviewByTokenHash(
      hashToken(token),
      new Date(),
    )

    if (!invite) throw this.createInvalidException()

    return toInvitePreview(invite)
  }

  async accept(userId: string, token: string): Promise<AcceptInviteResponse> {
    const invite = await this.invitesRepository.selectLinkByTokenHash(
      hashToken(token),
    )

    if (!invite) throw this.createInvalidException()

    const { id, role, workspaceId, workspace } = invite

    const isJoined = await this.join(userId, invite)

    if (isJoined) {
      const event: InviteAcceptedPayload = {
        inviteId: id,
        workspaceId,
        userId,
        role,
      }

      await emitBusEvent(this.eventEmitter, INVITE_BUS_EVENT.ACCEPTED, event)
    }

    return { workspaceSlug: workspace.slug }
  }

  private async join(userId: string, invite: InviteLinkRow): Promise<boolean> {
    try {
      return await this.spendOn(userId, invite)
    } catch (error) {
      if (!isForeignKeyError(error)) throw error

      throw this.createInvalidException()
    }
  }

  private spendOn(userId: string, invite: InviteLinkRow): Promise<boolean> {
    const { id, role, workspaceId } = invite

    return this.prisma.runTransaction(async () => {
      const isNew = await this.membersService.join(workspaceId, userId, role)

      if (!isNew) return false

      const isSpent = await this.invitesRepository.incrementUsedCount(id, new Date())

      if (!isSpent) throw this.createInvalidException()

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.INVITE_USED,
        actorId: userId,
        workspaceId,
        details: { inviteId: id, role },
      })

      return true
    })
  }

  private async findMemberPreview(
    token: string,
    userId?: string,
  ): Promise<InvitePreviewResponse | undefined> {
    if (userId === undefined) return

    const invite = await this.invitesRepository.selectMemberPreviewByTokenHash(
      hashToken(token),
    )

    if (!invite) return

    const membership = await this.workspaceAccessService.findMember(
      userId,
      invite.workspaceId,
    )

    if (!membership) return

    return toMemberInvitePreview(invite)
  }

  private createInvalidException() {
    return new NotFoundException(INVITE_LINK_INVALID_MESSAGE)
  }
}
