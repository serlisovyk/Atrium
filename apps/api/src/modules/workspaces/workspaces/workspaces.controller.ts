import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { WorkspacesService } from './workspaces.service'
import {
  CreateWorkspaceRequestDto,
  DeleteWorkspaceRequestDto,
  TransferWorkspaceRequestDto,
  UpdateWorkspaceRequestDto,
} from './workspaces.dto'
import { CurrentWorkspace } from './current-workspace.decorator'
import { WorkspaceMember } from './workspace-member.decorator'
import {
  WorkspacesCreateDocs,
  WorkspacesDeleteDocs,
  WorkspacesGetDocs,
  WorkspacesListDocs,
  WorkspacesTagDocs,
  WorkspacesTransferDocs,
  WorkspacesUpdateDocs,
} from './workspaces.swagger'
import { WORKSPACE_EDITOR_ROLES } from './workspaces.constants'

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

  @WorkspacesDeleteDocs()
  @WorkspaceMember(WORKSPACE_ROLE.OWNER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':slug')
  async delete(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: DeleteWorkspaceRequestDto,
  ) {
    await this.workspacesService.delete(user.id, context, body)
  }

  @WorkspacesTransferDocs()
  @WorkspaceMember(WORKSPACE_ROLE.OWNER)
  @HttpCode(HttpStatus.OK)
  @Post(':slug/transfer')
  async transfer(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: TransferWorkspaceRequestDto,
  ) {
    const workspace = await this.workspacesService.transfer(user.id, context, body)

    return { workspace }
  }

  @WorkspacesUpdateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Patch(':slug')
  async update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: UpdateWorkspaceRequestDto,
  ) {
    const workspace = await this.workspacesService.update(user.id, context, body)

    return { workspace }
  }
}
