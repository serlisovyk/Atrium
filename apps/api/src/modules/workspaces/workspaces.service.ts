import { ConflictException, Injectable } from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  WORKSPACE_ROLE,
  type CreateWorkspaceRequest,
  type Workspace,
} from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import {
  FIRST_SLUG_ATTEMPT,
  MAX_SLUG_ATTEMPTS,
  SLUG_TAKEN_MESSAGE,
  WORKSPACE_SELECT,
} from './workspaces.constants'
import { toSlugBase, toSlugCandidate, toWorkspace } from './workspaces.utils'

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    { name, slug }: CreateWorkspaceRequest,
  ): Promise<Workspace> {
    if (!slug) return this.createFromName(userId, name)

    const workspace = await this.insert(userId, name, slug)

    if (!workspace) throw this.createSlugTakenException()

    return workspace
  }

  async list(userId: string): Promise<Workspace[]> {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      select: { role: true, workspace: { select: WORKSPACE_SELECT } },
      orderBy: { createdAt: 'asc' },
    })

    return memberships.map(({ role, workspace }) => toWorkspace(workspace, role))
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
      const workspace = await this.prisma.workspace.create({
        data: {
          name,
          slug,
          memberships: { create: { userId, role: WORKSPACE_ROLE.OWNER } },
        },
        select: WORKSPACE_SELECT,
      })

      return toWorkspace(workspace, WORKSPACE_ROLE.OWNER)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      return null
    }
  }

  private createSlugTakenException() {
    return new ConflictException({
      message: SLUG_TAKEN_MESSAGE,
      details: { slug: FIELD_ERROR_CODE.SLUG_TAKEN },
    })
  }
}
