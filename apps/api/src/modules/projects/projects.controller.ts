import { Body, Controller, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces'
import { CreateProjectRequestDto } from './projects.dto'
import { ProjectsService } from './projects.service'
import { ProjectsCreateDocs, ProjectsTagDocs } from './projects.swagger'

@ProjectsTagDocs()
@Controller('workspaces/:slug/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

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
}
