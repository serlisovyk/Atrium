import { Injectable, NotFoundException } from '@nestjs/common'
import type { AcceptInviteResponse, InvitePreviewResponse } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { hashToken } from '@shared/utils'
import {
  INVITE_LINK_INVALID_MESSAGE,
  INVITE_LINK_SELECT,
  INVITE_PREVIEW_SELECT,
} from './invites.constants'
import { toActiveInviteWhere, toInvitePreview } from './invites.utils'

@Injectable()
export class InviteLinkService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(token: string): Promise<InvitePreviewResponse> {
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
      const { count: joined } = await transaction.membership.createMany({
        data: [{ userId, workspaceId, role }],
        skipDuplicates: true,
      })

      if (joined === 0) return { workspaceSlug: workspace.slug }

      const { count: spent } = await transaction.invite.updateMany({
        where: {
          id,
          ...toActiveInviteWhere(transaction.invite.fields.maxUses, new Date()),
        },
        data: { usedCount: { increment: 1 } },
      })

      if (spent === 0) throw this.createInvalidException()

      return { workspaceSlug: workspace.slug }
    })
  }

  private createInvalidException() {
    return new NotFoundException(INVITE_LINK_INVALID_MESSAGE)
  }
}
