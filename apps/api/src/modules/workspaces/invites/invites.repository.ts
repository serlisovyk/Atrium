import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toActiveInviteWhere } from './invites.utils'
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

  create(data: NewInvite): Promise<InviteRow> {
    return this.prisma.db.invite.create({ data, select: INVITE_SELECT })
  }

  findActiveOfWorkspace(workspaceId: string, now: Date): Promise<InviteRow[]> {
    return this.prisma.db.invite.findMany({
      where: this.toActiveOfWorkspaceWhere(workspaceId, now),
      select: INVITE_SELECT,
      orderBy: [...INVITE_ORDER],
    })
  }

  findActiveOfWorkspaceById(
    workspaceId: string,
    id: string,
    now: Date,
  ): Promise<InviteRow | null> {
    return this.prisma.db.invite.findFirst({
      where: { id, ...this.toActiveOfWorkspaceWhere(workspaceId, now) },
      select: INVITE_SELECT,
    })
  }

  findActivePreviewByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<InvitePreviewRow | null> {
    return this.prisma.db.invite.findFirst({
      where: { tokenHash, ...this.toActiveWhere(now) },
      select: INVITE_PREVIEW_SELECT,
    })
  }

  findMemberPreviewByTokenHash(
    tokenHash: string,
  ): Promise<InviteMemberPreviewRow | null> {
    return this.prisma.db.invite.findUnique({
      where: { tokenHash },
      select: INVITE_MEMBER_PREVIEW_SELECT,
    })
  }

  findLinkByTokenHash(tokenHash: string): Promise<InviteLinkRow | null> {
    return this.prisma.db.invite.findUnique({
      where: { tokenHash },
      select: INVITE_LINK_SELECT,
    })
  }

  async markRevoked(workspaceId: string, id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.invite.updateMany({
      where: { id, ...this.toActiveOfWorkspaceWhere(workspaceId, now) },
      data: { revokedAt: now },
    })

    return count > 0
  }

  async markUsed(id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.db.invite.updateMany({
      where: { id, ...this.toActiveWhere(now) },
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

  private toActiveWhere(now: Date) {
    return toActiveInviteWhere(this.prisma.db.invite.fields.maxUses, now)
  }

  private toActiveOfWorkspaceWhere(workspaceId: string, now: Date) {
    return { workspaceId, ...this.toActiveWhere(now) }
  }
}
