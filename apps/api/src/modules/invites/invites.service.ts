import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type {
  CreateInviteRequest,
  CreateInviteResponse,
  InvitesResponse,
} from '@atrium/shared'
import { Prisma, PrismaService } from '@common/prisma'
import {
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces'
import { generateToken, hashToken } from '@shared/utils'
import {
  INVITE_NOT_FOUND_MESSAGE,
  INVITE_ORDER,
  INVITE_SELECT,
} from './invites.constants'
import { canInvite, toExpiresAt, toInvite } from './invites.utils'

@Injectable()
export class InvitesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    { workspace, role: actorRole }: WorkspaceContext,
    userId: string,
    { role, expiresInDays, maxUses }: CreateInviteRequest,
  ): Promise<CreateInviteResponse> {
    if (!canInvite(actorRole, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const token = generateToken()

    const row = await this.prisma.invite.create({
      data: {
        workspaceId: workspace.id,
        createdById: userId,
        tokenHash: hashToken(token),
        role,
        maxUses,
        expiresAt: toExpiresAt(expiresInDays, new Date()),
      },
      select: INVITE_SELECT,
    })

    return { invite: toInvite(row), token }
  }

  async list({ workspace }: WorkspaceContext): Promise<InvitesResponse> {
    const rows = await this.prisma.invite.findMany({
      where: this.active(workspace.id),
      select: INVITE_SELECT,
      orderBy: [...INVITE_ORDER],
    })

    return { invites: rows.map(toInvite) }
  }

  async revoke(
    { workspace, role: actorRole }: WorkspaceContext,
    id: string,
  ): Promise<void> {
    const where = { id, ...this.active(workspace.id) }

    const invite = await this.prisma.invite.findFirst({
      where,
      select: INVITE_SELECT,
    })

    if (!invite) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)

    if (!canInvite(actorRole, invite.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const { count } = await this.prisma.invite.updateMany({
      where,
      data: { revokedAt: new Date() },
    })

    if (count === 0) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)
  }

  private active(workspaceId: string) {
    return {
      workspaceId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      OR: [
        { maxUses: null },
        { usedCount: { lt: this.prisma.invite.fields.maxUses } },
      ],
    } satisfies Prisma.InviteWhereInput
  }
}
