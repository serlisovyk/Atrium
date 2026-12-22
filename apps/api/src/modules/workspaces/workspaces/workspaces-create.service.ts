import { Injectable } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  WORKSPACE_ROLE,
  type CreateWorkspaceRequest,
  type Workspace,
  type WorkspaceResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { MembersService } from '@modules/workspaces/members'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { WorkspacesRepository } from './workspaces.repository'
import {
  toSlugBase,
  toSlugCandidates,
  toSlugTakenException,
  toWorkspace,
} from './workspaces.utils'

@Injectable()
export class WorkspacesCreateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly auditService: AuditService,
    private readonly membersService: MembersService,
  ) {}

  async create(
    userId: string,
    request: CreateWorkspaceRequest,
  ): Promise<WorkspaceResponse> {
    const workspace = await this.createFromRequest(userId, request)

    return { workspace }
  }

  private async createFromRequest(
    userId: string,
    request: CreateWorkspaceRequest,
  ): Promise<Workspace> {
    const { name, slug } = request

    if (!slug) return this.createFromName(userId, name)

    const workspace = await this.createWorkspace(userId, name, slug)

    if (!workspace) throw toSlugTakenException()

    return workspace
  }

  private async createFromName(userId: string, name: string): Promise<Workspace> {
    const baseSlug = toSlugBase(name)

    for (const slug of toSlugCandidates(baseSlug)) {
      const workspace = await this.createWorkspace(userId, name, slug)

      if (workspace) return workspace
    }

    throw toSlugTakenException()
  }

  private async createWorkspace(
    userId: string,
    name: string,
    slug: string,
  ): Promise<Workspace | null> {
    try {
      return await this.prisma.runTransaction(async () => {
        const workspace = await this.workspacesRepository.insert({ name, slug })

        await this.membersService.addOwner(workspace.id, userId)

        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { name: workspace.name, slug: workspace.slug },
        })

        return toWorkspace({ ...workspace, iconUrl: null }, WORKSPACE_ROLE.OWNER)
      })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      return null
    }
  }
}
