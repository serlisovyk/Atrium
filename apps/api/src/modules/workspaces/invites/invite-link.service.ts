import { Injectable, NotFoundException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  type AcceptInviteResponse,
  type InvitePreviewResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { MembersService } from '@modules/workspaces/members'
import { PrismaService } from '@common/prisma'
import { hashToken } from '@shared/utils'
import {
  INVITE_LINK_INVALID_MESSAGE,
  INVITE_LINK_SELECT,
  INVITE_MEMBER_PREVIEW_SELECT,
  INVITE_PREVIEW_SELECT,
} from './invites.constants'
import {
  toActiveInviteWhere,
  toInvitePreview,
  toMemberInvitePreview,
} from './invites.utils'

@Injectable()
export class InviteLinkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly membersService: MembersService,
  ) {}

  async preview(token: string, userId?: string): Promise<InvitePreviewResponse> {
    const memberPreview = await this.findMemberPreview(token, userId)

    if (memberPreview) return memberPreview

    const invite = await this.prisma.invite.findFirst({
      where: {
        tokenHash: hashToken(token),
        ...toActiveInviteWhere(this.prisma.invite.fields.maxUses, new Date()),
      },
      select: INVITE_PREVIEW_SELECT,
    })

    if (!invite) throw this.createInvalidException()

    return toInvitePreview(invite)
  }

  async accept(userId: string, token: string): Promise<AcceptInviteResponse> {
    const invite = await this.prisma.invite.findUnique({
      where: { tokenHash: hashToken(token) },
      select: INVITE_LINK_SELECT,
    })

    if (!invite) throw this.createInvalidException()

    const { id, role, workspaceId, workspace } = invite

    return this.prisma.$transaction(async (transaction) => {
      const isJoined = await this.membersService.join(
        workspaceId,
        userId,
        role,
        transaction,
      )

      if (!isJoined) return { workspaceSlug: workspace.slug }

      const { count: spent } = await transaction.invite.updateMany({
        where: {
          id,
          ...toActiveInviteWhere(transaction.invite.fields.maxUses, new Date()),
        },
        data: { usedCount: { increment: 1 } },
      })

      if (spent === 0) throw this.createInvalidException()

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.INVITE_USED,
          actorId: userId,
          workspaceId,
          details: { inviteId: id, role },
        },
        transaction,
      )

      return { workspaceSlug: workspace.slug }
    })
  }

  private async findMemberPreview(
    token: string,
    userId?: string,
  ): Promise<InvitePreviewResponse | undefined> {
    if (userId === undefined) return

    const invite = await this.prisma.invite.findUnique({
      where: { tokenHash: hashToken(token) },
      select: INVITE_MEMBER_PREVIEW_SELECT,
    })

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
