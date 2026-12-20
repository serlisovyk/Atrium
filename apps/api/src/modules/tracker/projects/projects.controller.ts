import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { ProjectsArchiveService } from './projects-archive.service'
import { ProjectsService } from './projects.service'
import {
  CreateProjectRequestDto,
  DeleteProjectRequestDto,
  ProjectParamsDto,
  UpdateProjectRequestDto,
} from './projects.dto'
import {
  ProjectsArchiveDocs,
  ProjectsCreateDocs,
  ProjectsDeleteDocs,
  ProjectsListDocs,
  ProjectsOpenDocs,
  ProjectsRestoreDocs,
  ProjectsTagDocs,
  ProjectsUpdateDocs,
} from './projects.swagger'

@ProjectsTagDocs()
@Controller('workspaces/:slug/projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsArchiveService: ProjectsArchiveService,
  ) {}

  @ProjectsCreateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: CreateProjectRequestDto,
  ) {
    return this.projectsService.create(context, user.id, body)
  }

  @ProjectsListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
  ) {
    return this.projectsService.list(context, user.id)
  }

  @ProjectsOpenDocs()
  @WorkspaceMember()
  @Get(':key')
  open(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
  ) {
    return this.projectsService.open(context, user.id, key)
  }

  @ProjectsUpdateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Patch(':key')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
    @Body() body: UpdateProjectRequestDto,
  ) {
    return this.projectsService.change(context, user.id, key, body)
  }

  @ProjectsArchiveDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post(':key/archive')
  archive(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
  ) {
    return this.projectsArchiveService.archive(context, user.id, key)
  }

  @ProjectsRestoreDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post(':key/restore')
  restore(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
  ) {
    return this.projectsArchiveService.restore(context, user.id, key)
  }

  @ProjectsDeleteDocs()
  @WorkspaceMember(WORKSPACE_ROLE.OWNER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':key')
  async delete(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectParamsDto,
    @Body() body: DeleteProjectRequestDto,
  ) {
    await this.projectsService.remove(context, user.id, key, body)
  }
}
