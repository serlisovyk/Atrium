import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  WORKSPACE_ROLE,
  type AuditEventsQuery,
  type AuditEventsResponse,
  type CreateWorkspaceRequest,
  type DeleteWorkspaceRequest,
  type TransferWorkspaceRequest,
  type UpdateWorkspaceRequest,
  type Workspace,
  type WorkspaceRole,
  type WorkspacesResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_SELECT,
  WORKSPACE_EDITOR_ROLES,
  WORKSPACE_FORBIDDEN_MESSAGE,
  WORKSPACE_NOT_FOUND_MESSAGE,
  type WorkspaceContext,
  type WorkspaceRow,
} from '@modules/workspaces/access'
import { isUniqueConstraintError, PrismaService, type Prisma } from '@common/prisma'
import {
  FIRST_SLUG_ATTEMPT,
  MAX_SLUG_ATTEMPTS,
  OWNER_TRANSFER_TO_SELF_MESSAGE,
  SLUG_TAKEN_MESSAGE,
  WORKSPACE_NAME_MISMATCH_MESSAGE,
} from './workspaces.constants'
import { toSlugBase, toSlugCandidate, toWorkspace } from './workspaces.utils'

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
    private readonly realtimeService: RealtimeService,
    private readonly projectsService: ProjectsService,
    private readonly projectGuestsService: ProjectGuestsService,
  ) {}

  async create(
    userId: string,
    { name, slug }: CreateWorkspaceRequest,
  ): Promise<Workspace> {
    if (!slug) return this.createFromName(userId, name)

    const workspace = await this.insert(userId, name, slug)

    if (!workspace) throw this.createSlugTakenException()

    return workspace
  }

  async list(userId: string): Promise<WorkspacesResponse> {
    const [memberships, lastWorkspaceId] = await Promise.all([
      this.prisma.membership.findMany({
        where: { userId },
        select: { role: true, workspace: { select: WORKSPACE_SELECT } },
        orderBy: { createdAt: 'asc' },
      }),
      this.usersService.findLastWorkspaceId(userId),
    ])

    const lastWorkspace = memberships.find(
      ({ workspace }) => workspace.id === lastWorkspaceId,
    )

    const workspaces = memberships.map(({ role, workspace }) =>
      toWorkspace(workspace, role),
    )

    const lastWorkspaceSlug = lastWorkspace?.workspace.slug ?? null

    return { workspaces, lastWorkspaceSlug }
  }

  async open(
    userId: string,
    { workspace, role }: WorkspaceContext,
  ): Promise<Workspace> {
    await this.usersService.setLastWorkspace(userId, workspace.id)

    return toWorkspace(workspace, role)
  }

  listAudit(
    { workspace, role }: WorkspaceContext,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    const readerRoles: readonly WorkspaceRole[] = WORKSPACE_EDITOR_ROLES

    if (!readerRoles.includes(role)) {
      throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)
    }

    return this.auditService.listWorkspaceEvents(workspace.id, query)
  }

  async update(
    userId: string,
    { workspace, role }: WorkspaceContext,
    data: UpdateWorkspaceRequest,
  ): Promise<Workspace> {
    try {
      const updated = await this.prisma.$transaction(async (transaction) => {
        const row = await transaction.workspace.update({
          where: { id: workspace.id },
          data,
          select: WORKSPACE_SELECT,
        })

        await this.recordChanges(userId, workspace, row, transaction)

        return row
      })

      return toWorkspace(updated, role)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw this.createSlugTakenException()
    }
  }

  async delete(
    userId: string,
    { workspace }: WorkspaceContext,
    { name }: DeleteWorkspaceRequest,
  ): Promise<void> {
    if (name !== workspace.name) {
      throw new BadRequestException({
        message: WORKSPACE_NAME_MISMATCH_MESSAGE,
        details: { name: FIELD_ERROR_CODE.INVALID },
      })
    }

    const audience = await this.prisma.$transaction(async (transaction) => {
      const members = await transaction.membership.findMany({
        where: { workspaceId: workspace.id },
        select: { userId: true },
      })

      const projectIds = await this.projectsService.findIds(
        workspace.id,
        transaction,
      )

      await transaction.workspace.delete({ where: { id: workspace.id } })

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { name: workspace.name, slug: workspace.slug },
        },
        transaction,
      )

      return {
        userIds: members.map(({ userId: memberId }) => memberId),
        projectIds,
      }
    })

    this.realtimeService.revokeWorkspaceAccess(
      audience.userIds,
      workspace.id,
      audience.projectIds,
    )
  }

  async transfer(
    userId: string,
    { workspace }: WorkspaceContext,
    { userId: newOwnerId }: TransferWorkspaceRequest,
  ): Promise<Workspace> {
    if (newOwnerId === userId) {
      throw new BadRequestException({
        message: OWNER_TRANSFER_TO_SELF_MESSAGE,
        details: { userId: FIELD_ERROR_CODE.INVALID },
      })
    }

    await this.prisma.$transaction(async (transaction) => {
      const promoted = await transaction.membership.updateMany({
        where: {
          userId: newOwnerId,
          workspaceId: workspace.id,
          role: { not: WORKSPACE_ROLE.OWNER },
        },
        data: { role: WORKSPACE_ROLE.OWNER },
      })

      if (promoted.count === 0) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

      await this.projectGuestsService.removeFromAll(
        workspace.id,
        newOwnerId,
        transaction,
      )

      const demoted = await transaction.membership.updateMany({
        where: { userId, workspaceId: workspace.id, role: WORKSPACE_ROLE.OWNER },
        data: { role: WORKSPACE_ROLE.ADMIN },
      })

      if (demoted.count === 0) {
        throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
      }

      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED,
          actorId: userId,
          targetId: newOwnerId,
          workspaceId: workspace.id,
        },
        transaction,
      )
    })

    return toWorkspace(workspace, WORKSPACE_ROLE.ADMIN)
  }

  private async createFromName(userId: string, name: string): Promise<Workspace> {
    const baseSlug = toSlugBase(name)

    for (
      let attempt = FIRST_SLUG_ATTEMPT;
      attempt <= MAX_SLUG_ATTEMPTS;
      attempt += 1
    ) {
      const slug = toSlugCandidate(baseSlug, attempt)

      const workspace = await this.insert(userId, name, slug)

      if (workspace) return workspace
    }

    throw this.createSlugTakenException()
  }

  private async insert(
    userId: string,
    name: string,
    slug: string,
  ): Promise<Workspace | null> {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const workspace = await transaction.workspace.create({
          data: {
            name,
            slug,
            memberships: { create: { userId, role: WORKSPACE_ROLE.OWNER } },
          },
          select: WORKSPACE_SELECT,
        })

        await this.auditService.record(
          {
            type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
            actorId: userId,
            workspaceId: workspace.id,
            details: { name: workspace.name, slug: workspace.slug },
          },
          transaction,
        )

        return toWorkspace(workspace, WORKSPACE_ROLE.OWNER)
      })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      return null
    }
  }

  private async recordChanges(
    userId: string,
    before: WorkspaceRow,
    after: WorkspaceRow,
    client: Pick<Prisma.TransactionClient, 'auditEvent'>,
  ) {
    if (after.name !== before.name) {
      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
          actorId: userId,
          workspaceId: before.id,
          details: { from: before.name, to: after.name },
        },
        client,
      )
    }

    if (after.slug !== before.slug) {
      await this.auditService.record(
        {
          type: AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED,
          actorId: userId,
          workspaceId: before.id,
          details: { from: before.slug, to: after.slug },
        },
        client,
      )
    }
  }

  private createSlugTakenException() {
    return new ConflictException({
      message: SLUG_TAKEN_MESSAGE,
      details: { slug: FIELD_ERROR_CODE.SLUG_TAKEN },
    })
  }
}
