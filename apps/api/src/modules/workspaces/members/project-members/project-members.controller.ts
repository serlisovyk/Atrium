import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { ProjectMembersService } from './project-members.service'
import {
  ProjectMembersParamsDto,
  ProjectMembersQueryDto,
} from './project-members.dto'
import {
  ProjectMembersListDocs,
  ProjectMembersTagDocs,
} from './project-members.swagger'

@ProjectMembersTagDocs()
@Controller('workspaces/:slug/projects/:key/members')
export class ProjectMembersController {
  constructor(private readonly projectMembersService: ProjectMembersService) {}

  @ProjectMembersListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectMembersParamsDto,
    @Query() query: ProjectMembersQueryDto,
  ) {
    return this.projectMembersService.list(context, user.id, key, query)
  }
}
