import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  type CreateInviteRequest,
  type CreateInviteResponse,
  type InvitesResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import {
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { generateToken, hashToken } from '@shared/utils'
import {
  canInvite,
  toActiveInviteWhere,
  toExpiresAt,
  toInvite,
} from './invites.utils'
import {
  INVITE_NOT_FOUND_MESSAGE,
  INVITE_ORDER,
  INVITE_SELECT,
} from './invites.constants'

@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(
    context: WorkspaceContext,
    userId: string,
    request: CreateInviteRequest,
  ): Promise<CreateInviteResponse> {
    const { workspace, role: actorRole } = context
    const { role, expiresInDays, maxUses } = request

    if (!canInvite(actorRole, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const token = generateToken()

    const row = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.invite.create({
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

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.INVITE_CREATED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { inviteId: created.id, role },
        },
        transaction,
      )

      return created
    })

    return { invite: toInvite(row), token }
  }

  async list({ workspace }: WorkspaceContext): Promise<InvitesResponse> {
    const rows = await this.prisma.invite.findMany({
      where: this.active(workspace.id),
      select: INVITE_SELECT,
      orderBy: [...INVITE_ORDER],
    })

    const invites = rows.map(toInvite)

    return { invites }
  }

  async revoke(
    context: WorkspaceContext,
    userId: string,
    id: string,
  ): Promise<void> {
    const { workspace, role: actorRole } = context

    const where = { id, ...this.active(workspace.id) }

    const invite = await this.prisma.invite.findFirst({
      where,
      select: INVITE_SELECT,
    })

    if (!invite) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)

    if (!canInvite(actorRole, invite.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const isRevoked = await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.invite.updateMany({
        where,
        data: { revokedAt: new Date() },
      })

      if (count === 0) return false

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.INVITE_REVOKED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { inviteId: invite.id, role: invite.role },
        },
        transaction,
      )

      return true
    })

    if (!isRevoked) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)
  }

  private active(workspaceId: string) {
    return {
      workspaceId,
      ...toActiveInviteWhere(this.prisma.invite.fields.maxUses, new Date()),
    }
  }
}
