import { Controller, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { SampleProjectService } from './sample-project.service'
import {
  SampleProjectCreateDocs,
  SampleProjectTagDocs,
} from './sample-project.swagger'

@SampleProjectTagDocs()
@Controller('workspaces/:slug/projects/sample')
export class SampleProjectController {
  constructor(private readonly sampleProjectService: SampleProjectService) {}

  @SampleProjectCreateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
  ) {
    return this.sampleProjectService.create(context, user.id)
  }
}
