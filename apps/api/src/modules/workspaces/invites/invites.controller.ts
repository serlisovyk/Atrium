import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { InvitesService } from './invites.service'
import {
  CreateInviteRequestDto,
  InviteParamsDto,
  InvitesQueryDto,
} from './invites.dto'
import {
  InvitesCreateDocs,
  InvitesListDocs,
  InvitesRevokeDocs,
  InvitesTagDocs,
} from './invites.swagger'

@InvitesTagDocs()
@Controller('workspaces/:slug/invites')
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @InvitesCreateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: CreateInviteRequestDto,
  ) {
    return this.invitesService.create(context, user.id, body)
  }

  @InvitesListDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Get()
  list(
    @CurrentWorkspace() context: WorkspaceContext,
    @Query() query: InvitesQueryDto,
  ) {
    return this.invitesService.list(context, query)
  }

  @InvitesRevokeDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async revoke(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { id }: InviteParamsDto,
  ) {
    await this.invitesService.revoke(context, user.id, id)
  }
}
