import { Body, Controller, Get, Patch, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import { CurrentWorkspace } from './current-workspace.decorator'
import { WorkspaceMember } from './workspace-member.decorator'
import {
  CreateWorkspaceRequestDto,
  UpdateWorkspaceRequestDto,
} from './workspaces.dto'
import { WORKSPACE_EDITOR_ROLES } from './workspaces.constants'
import { WorkspacesService } from './workspaces.service'
import {
  WorkspacesCreateDocs,
  WorkspacesGetDocs,
  WorkspacesListDocs,
  WorkspacesTagDocs,
  WorkspacesUpdateDocs,
} from './workspaces.swagger'
import type { WorkspaceContext } from './workspaces.types'

@WorkspacesTagDocs()
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @WorkspacesCreateDocs()
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateWorkspaceRequestDto,
  ) {
    const workspace = await this.workspacesService.create(user.id, body)

    return { workspace }
  }

  @WorkspacesListDocs()
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.workspacesService.list(user.id)
  }

  @WorkspacesGetDocs()
  @WorkspaceMember()
  @Get(':slug')
  async get(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
  ) {
    const workspace = await this.workspacesService.open(user.id, context)

    return { workspace }
  }

  @WorkspacesUpdateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Patch(':slug')
  async update(
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: UpdateWorkspaceRequestDto,
  ) {
    const workspace = await this.workspacesService.update(context, body)

    return { workspace }
  }
}
