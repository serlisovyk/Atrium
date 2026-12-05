import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  WORKSPACE_ROLE,
  type CreateWorkspaceRequest,
  type DeleteWorkspaceRequest,
  type UpdateWorkspaceRequest,
  type Workspace,
  type WorkspacesResponse,
} from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { UsersService } from '@modules/users'
import {
  FIRST_SLUG_ATTEMPT,
  MAX_SLUG_ATTEMPTS,
  SLUG_TAKEN_MESSAGE,
  WORKSPACE_NAME_MISMATCH_MESSAGE,
  WORKSPACE_SELECT,
} from './workspaces.constants'
import type { WorkspaceContext } from './workspaces.types'
import { toSlugBase, toSlugCandidate, toWorkspace } from './workspaces.utils'

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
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

  async update(
    { workspace, role }: WorkspaceContext,
    data: UpdateWorkspaceRequest,
  ): Promise<Workspace> {
    try {
      const updated = await this.prisma.workspace.update({
        where: { id: workspace.id },
        data,
        select: WORKSPACE_SELECT,
      })

      return toWorkspace(updated, role)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw this.createSlugTakenException()
    }
  }

  async delete(
    { workspace }: WorkspaceContext,
    { name }: DeleteWorkspaceRequest,
  ): Promise<void> {
    if (name !== workspace.name) {
      throw new BadRequestException({
        message: WORKSPACE_NAME_MISMATCH_MESSAGE,
        details: { name: FIELD_ERROR_CODE.INVALID },
      })
    }

    await this.prisma.workspace.delete({ where: { id: workspace.id } })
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
