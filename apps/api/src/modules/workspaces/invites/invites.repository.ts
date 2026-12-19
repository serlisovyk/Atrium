import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toActiveInviteWhere, toActiveOfWorkspaceInviteWhere } from './invites.utils'
import {
  INVITE_LINK_SELECT,
  INVITE_MEMBER_PREVIEW_SELECT,
  INVITE_ORDER,
  INVITE_PREVIEW_SELECT,
  INVITE_SELECT,
} from './invites.constants'
import type {
  InviteLinkRow,
  InviteMemberPreviewRow,
  InvitePreviewRow,
  InviteRow,
  NewInvite,
} from './invites.types'

@Injectable()
export class InvitesRepository {
  constructor(private readonly prisma: PrismaService) {}

  insert(data: NewInvite): Promise<InviteRow> {
    return this.prisma.db.invite.create({ data, select: INVITE_SELECT })
  }

  selectActivePageOfWorkspace(
    workspaceId: string,
    now: Date,
    page: number,
    pageSize: number,
  ): Promise<InviteRow[]> {
    return this.prisma.db.invite.findMany({
      where: toActiveOfWorkspaceInviteWhere(
        this.prisma.db.invite.fields.maxUses,
        workspaceId,
        now,
      ),
      select: INVITE_SELECT,
      orderBy: [...INVITE_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countActiveOfWorkspace(workspaceId: string, now: Date): Promise<number> {
    return this.prisma.db.invite.count({
      where: toActiveOfWorkspaceInviteWhere(
        this.prisma.db.invite.fields.maxUses,
        workspaceId,
        now,
      ),
    })
  }

  selectActiveOfWorkspaceById(
    workspaceId: string,
    id: string,
    now: Date,
  ): Promise<InviteRow | null> {
    return this.prisma.db.invite.findFirst({
      where: {
        id,
        ...toActiveOfWorkspaceInviteWhere(
          this.prisma.db.invite.fields.maxUses,
          workspaceId,
          now,
        ),
      },
      select: INVITE_SELECT,
    })
  }

  selectActivePreviewByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<InvitePreviewRow | null> {
    return this.prisma.db.invite.findFirst({
      where: {
        tokenHash,
        ...toActiveInviteWhere(this.prisma.db.invite.fields.maxUses, now),
      },
      select: INVITE_PREVIEW_SELECT,
    })
  }

  selectMemberPreviewByTokenHash(
    tokenHash: string,
  ): Promise<InviteMemberPreviewRow | null> {
    return this.prisma.db.invite.findUnique({
      where: { tokenHash },
      select: INVITE_MEMBER_PREVIEW_SELECT,
    })
  }

  selectLinkByTokenHash(tokenHash: string): Promise<InviteLinkRow | null> {
    return this.prisma.db.invite.findUnique({
      where: { tokenHash },
      select: INVITE_LINK_SELECT,
    })
  }

  async updateRevokedAt(
    workspaceId: string,
    id: string,
    now: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.invite.updateMany({
      where: {
        id,
        ...toActiveOfWorkspaceInviteWhere(
          this.prisma.db.invite.fields.maxUses,
          workspaceId,
          now,
        ),
      },
      data: { revokedAt: now },
    })

    return count > 0
  }

  async incrementUsedCount(id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.invite.updateMany({
      where: {
        id,
        ...toActiveInviteWhere(this.prisma.db.invite.fields.maxUses, now),
      },
      data: { usedCount: { increment: 1 } },
    })

    return count > 0
  }

  async deleteEndedBefore(cutoff: Date): Promise<number> {
    const { count } = await this.prisma.db.invite.deleteMany({
      where: { OR: [{ expiresAt: { lt: cutoff } }, { revokedAt: { lt: cutoff } }] },
    })

    return count
  }
}
