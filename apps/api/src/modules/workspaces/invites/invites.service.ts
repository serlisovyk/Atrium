import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  type CreateInviteRequest,
  type CreateInviteResponse,
  type InvitesResponse,
  type PageQuery,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { AvatarUrlsService, type ToAvatarUrl } from '@modules/platform/files/avatars'
import {
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { generateToken, hashToken } from '@shared/utils'
import { InvitesRepository } from './invites.repository'
import { canInvite, toExpiresAt, toInvite } from './invites.utils'
import { INVITE_NOT_FOUND_MESSAGE, INVITE_RETENTION_MS } from './invites.constants'
import type { InviteRow } from './invites.types'

@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invitesRepository: InvitesRepository,
    private readonly auditService: AuditService,
    private readonly avatarUrlsService: AvatarUrlsService,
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

    const row = await this.prisma.runTransaction(async () => {
      const created = await this.invitesRepository.insert({
        workspaceId: workspace.id,
        createdById: userId,
        tokenHash: hashToken(token),
        role,
        maxUses,
        expiresAt: toExpiresAt(expiresInDays, new Date()),
      })

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.INVITE_CREATED,
        actorId: userId,
        workspaceId: workspace.id,
        details: { inviteId: created.id, role },
      })

      return created
    })

    const toAvatarUrl = await this.createAvatarLookup([row])

    return { invite: toInvite(row, toAvatarUrl), token }
  }

  async list(
    { workspace }: WorkspaceContext,
    { page, pageSize }: PageQuery,
  ): Promise<InvitesResponse> {
    const now = new Date()

    const [rows, total] = await Promise.all([
      this.invitesRepository.selectActivePageOfWorkspace(
        workspace.id,
        now,
        page,
        pageSize,
      ),
      this.invitesRepository.countActiveOfWorkspace(workspace.id, now),
    ])

    const toAvatarUrl = await this.createAvatarLookup(rows)

    const invites = rows.map((row) => toInvite(row, toAvatarUrl))

    return { invites, total, page, pageSize }
  }

  private createAvatarLookup(rows: readonly InviteRow[]): Promise<ToAvatarUrl> {
    return this.avatarUrlsService.createLookup(
      rows.map(({ createdBy }) => createdBy.avatarFile),
    )
  }

  removeExpired(): Promise<number> {
    const cutoff = new Date(Date.now() - INVITE_RETENTION_MS)

    return this.invitesRepository.deleteEndedBefore(cutoff)
  }

  async revoke(
    context: WorkspaceContext,
    userId: string,
    id: string,
  ): Promise<void> {
    const { workspace, role: actorRole } = context

    const invite = await this.invitesRepository.selectActiveOfWorkspaceById(
      workspace.id,
      id,
      new Date(),
    )

    if (!invite) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)

    if (!canInvite(actorRole, invite.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const isRevoked = await this.prisma.runTransaction(async () => {
      const isMarked = await this.invitesRepository.updateRevokedAt(
        workspace.id,
        id,
        new Date(),
      )

      if (!isMarked) return false

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.INVITE_REVOKED,
        actorId: userId,
        workspaceId: workspace.id,
        details: { inviteId: invite.id, role: invite.role },
      })

      return true
    })

    if (!isRevoked) throw new NotFoundException(INVITE_NOT_FOUND_MESSAGE)
  }
}
