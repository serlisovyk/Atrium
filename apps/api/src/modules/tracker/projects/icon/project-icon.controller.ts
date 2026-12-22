import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { ProjectParamsDto } from '../projects.dto'
import { ProjectsTagDocs } from '../projects.swagger'
import { ProjectIconService } from './project-icon.service'
import { SetProjectIconRequestDto } from './project-icon.dto'
import { ProjectIconRemoveDocs, ProjectIconSetDocs } from './project-icon.swagger'

@ProjectsTagDocs()
@Controller('workspaces/:slug/projects/:key/icon')
export class ProjectIconController {
  constructor(private readonly projectIconService: ProjectIconService) {}

  @ProjectIconSetDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Put()
  setIcon(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
    @Body() { fileId }: SetProjectIconRequestDto,
  ) {
    return this.projectIconService.setIcon(context, user.id, key, fileId)
  }

  @ProjectIconRemoveDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete()
  async removeIcon(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
  ) {
    await this.projectIconService.removeIcon(context, user.id, key)
  }
}
