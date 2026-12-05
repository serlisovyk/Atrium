import { Body, Controller, Get, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import { CreateWorkspaceRequestDto } from './workspaces.dto'
import { WorkspacesService } from './workspaces.service'
import {
  WorkspacesCreateDocs,
  WorkspacesListDocs,
  WorkspacesTagDocs,
} from './workspaces.swagger'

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
  async list(@CurrentUser() user: AuthUser) {
    const workspaces = await this.workspacesService.list(user.id)

    return { workspaces }
  }
}
