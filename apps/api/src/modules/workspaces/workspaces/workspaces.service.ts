import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  WORKSPACE_ROLE,
  type AuditEventsQuery,
  type AuditEventsResponse,
  type DeleteWorkspaceRequest,
  type TransferWorkspaceRequest,
  type UpdateWorkspaceRequest,
  type Workspace,
  type WorkspaceResponse,
  type WorkspaceRole,
  type WorkspacesResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { IconUrlsService } from '@modules/platform/files/icons'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  isWorkspaceEditor,
  WORKSPACE_FORBIDDEN_MESSAGE,
  WORKSPACE_NOT_FOUND_MESSAGE,
  type WorkspaceContext,
  type WorkspaceRow,
} from '@modules/workspaces/access'
import { MembersService } from '@modules/workspaces/members'
import { emitBusEvent } from '@common/events'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { WorkspacesRepository } from './workspaces.repository'
import {
  toSlugTakenException,
  toWorkspace,
  toWorkspaceUpdatedPayload,
} from './workspaces.utils'
import {
  OWNER_TRANSFER_TO_SELF_MESSAGE,
  WORKSPACE_NAME_MISMATCH_MESSAGE,
} from './workspaces.constants'
import type { WorkspaceDeletedPayload } from './workspaces.types'

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectsService: ProjectsService,
    private readonly projectGuestsService: ProjectGuestsService,
    private readonly membersService: MembersService,
    private readonly iconUrlsService: IconUrlsService,
  ) {}

  async list(userId: string): Promise<WorkspacesResponse> {
    const [memberships, lastWorkspaceId] = await Promise.all([
      this.membersService.findWorkspacesOf(userId),
      this.usersService.findLastWorkspaceId(userId),
    ])

    const lastWorkspace = memberships.find(
      ({ workspace }) => workspace.id === lastWorkspaceId,
    )

    const toIconUrl = await this.iconUrlsService.createLookup(
      memberships.map(({ workspace }) => workspace.iconFile),
    )

    const workspaces = memberships.map(({ role, workspace }) => {
      const { iconFile, ...row } = workspace

      return toWorkspace({ ...row, iconUrl: toIconUrl(iconFile) }, role)
    })

    const lastWorkspaceSlug = lastWorkspace?.workspace.slug ?? null

    return { workspaces, lastWorkspaceSlug }
  }

  get(context: WorkspaceContext): Promise<WorkspaceResponse> {
    const { workspace, role } = context

    return this.present(workspace, role)
  }

  async open(userId: string, context: WorkspaceContext): Promise<WorkspaceResponse> {
    await this.usersService.setLastWorkspace(userId, context.workspace.id)

    return this.get(context)
  }

  listAudit(
    context: WorkspaceContext,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    const { workspace, role } = context

    if (!isWorkspaceEditor(role)) {
      throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)
    }

    return this.auditService.listWorkspaceEvents(workspace.id, query)
  }

  async change(
    userId: string,
    context: WorkspaceContext,
    changes: UpdateWorkspaceRequest,
  ): Promise<WorkspaceResponse> {
    const { workspace, role } = context

    try {
      const updatedRow = await this.prisma.runTransaction(async () => {
        const row = await this.workspacesRepository.updateSettings(
          workspace.id,
          changes,
        )

        await this.recordChanges(userId, workspace, row)

        return row
      })

      const view = await this.iconUrlsService.replaceFile(updatedRow)

      const updatedWorkspace = toWorkspace(view, role)

      const isChanged =
        updatedRow.name !== workspace.name || updatedRow.slug !== workspace.slug

      if (isChanged) await this.announceUpdate(updatedWorkspace)

      return { workspace: updatedWorkspace }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw toSlugTakenException()
    }
  }

  async remove(
    userId: string,
    context: WorkspaceContext,
    request: DeleteWorkspaceRequest,
  ): Promise<void> {
    const { workspace } = context

    if (request.name !== workspace.name) {
      throw new BadRequestException({
        message: WORKSPACE_NAME_MISMATCH_MESSAGE,
        details: { name: FIELD_ERROR_CODE.INVALID },
      })
    }

    const audience = await this.prisma.runTransaction(async () => {
      const userIds = await this.membersService.findUserIds(workspace.id)

      const projectIds = await this.projectsService.findIds(workspace.id)

      await this.workspacesRepository.delete(workspace.id)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
        actorId: userId,
        workspaceId: workspace.id,
        details: { name: workspace.name, slug: workspace.slug },
      })

      return { userIds, projectIds }
    })

    const event: WorkspaceDeletedPayload = {
      workspaceId: workspace.id,
      userIds: audience.userIds,
      projectIds: audience.projectIds,
    }

    await emitBusEvent(this.eventEmitter, WORKSPACE_BUS_EVENT.DELETED, event)
  }

  async transfer(
    userId: string,
    context: WorkspaceContext,
    request: TransferWorkspaceRequest,
  ): Promise<WorkspaceResponse> {
    const { workspace } = context

    const { userId: newOwnerId } = request

    if (newOwnerId === userId) {
      throw new BadRequestException({
        message: OWNER_TRANSFER_TO_SELF_MESSAGE,
        details: { userId: FIELD_ERROR_CODE.INVALID },
      })
    }

    await this.prisma.runTransaction(async () => {
      const isPromoted = await this.membersService.promoteToOwner(
        workspace.id,
        newOwnerId,
      )

      if (!isPromoted) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

      await this.projectGuestsService.removeFromAll(workspace.id, newOwnerId)

      const isDemoted = await this.membersService.demoteOwner(workspace.id, userId)

      if (!isDemoted) throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED,
        actorId: userId,
        targetId: newOwnerId,
        workspaceId: workspace.id,
      })
    })

    return this.present(workspace, WORKSPACE_ROLE.ADMIN)
  }

  async announceUpdate(workspace: Workspace): Promise<void> {
    const event = toWorkspaceUpdatedPayload(workspace)

    await emitBusEvent(this.eventEmitter, WORKSPACE_BUS_EVENT.UPDATED, event)
  }

  private async present(
    workspace: WorkspaceRow,
    role: WorkspaceRole,
  ): Promise<WorkspaceResponse> {
    const iconFile = await this.workspacesRepository.selectIconFile(workspace.id)

    const view = await this.iconUrlsService.replaceFile({ ...workspace, iconFile })

    const presentedWorkspace = toWorkspace(view, role)

    return { workspace: presentedWorkspace }
  }

  private async recordChanges(
    userId: string,
    before: WorkspaceRow,
    after: WorkspaceRow,
  ) {
    if (after.name !== before.name) {
      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
        actorId: userId,
        workspaceId: before.id,
        details: { from: before.name, to: after.name },
      })
    }

    if (after.slug !== before.slug) {
      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED,
        actorId: userId,
        workspaceId: before.id,
        details: { from: before.slug, to: after.slug },
      })
    }
  }
}
