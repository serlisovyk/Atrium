import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { MembersService } from './members.service'
import { MemberParamsDto, UpdateMemberRequestDto } from './members.dto'
import {
  MembersLeaveDocs,
  MembersListDocs,
  MembersRemoveDocs,
  MembersTagDocs,
  MembersUpdateDocs,
} from './members.swagger'

@MembersTagDocs()
@Controller('workspaces/:slug/members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @MembersListDocs()
  @WorkspaceMember()
  @Get()
  list(@CurrentWorkspace() context: WorkspaceContext) {
    return this.membersService.list(context)
  }

  @MembersLeaveDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('me')
  async leave(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
  ) {
    await this.membersService.leave(context, user.id)
  }

  @MembersUpdateDocs()
  @WorkspaceMember()
  @Patch(':userId')
  async update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { userId }: MemberParamsDto,
    @Body() body: UpdateMemberRequestDto,
  ) {
    const member = await this.membersService.changeRole(
      context,
      user.id,
      userId,
      body,
    )

    return { member }
  }

  @MembersRemoveDocs()
  @WorkspaceMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':userId')
  async remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { userId }: MemberParamsDto,
  ) {
    if (userId === user.id) {
      await this.membersService.leave(context, user.id)

      return
    }

    await this.membersService.remove(context, user.id, userId)
  }
}
