import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
} from '@modules/workspaces/workspaces'
import { ProjectParamsDto } from '../projects.dto'
import { ProjectGuestsService } from './project-guests.service'
import {
  AddProjectGuestRequestDto,
  ProjectGuestParamsDto,
} from './project-guests.dto'
import {
  ProjectGuestsAddDocs,
  ProjectGuestsListDocs,
  ProjectGuestsRemoveDocs,
  ProjectGuestsTagDocs,
} from './project-guests.swagger'

@ProjectGuestsTagDocs()
@Controller('workspaces/:slug/projects/:key/guests')
export class ProjectGuestsController {
  constructor(private readonly projectGuestsService: ProjectGuestsService) {}

  @ProjectGuestsListDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Get()
  list(
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
  ) {
    return this.projectGuestsService.list(context, key)
  }

  @ProjectGuestsAddDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Post()
  add(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
    @Body() body: AddProjectGuestRequestDto,
  ) {
    return this.projectGuestsService.add(context, user.id, key, body)
  }

  @ProjectGuestsRemoveDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':userId')
  async remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key, userId }: ProjectGuestParamsDto,
  ) {
    await this.projectGuestsService.remove(context, user.id, key, userId)
  }
}
