import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/auth'
import {
  AdminUserParamsDto,
  AdminUsersQueryDto,
  BanUserRequestDto,
} from './admin.dto'
import { AdminService } from './admin.service'
import {
  AdminBanUserDocs,
  AdminListUsersDocs,
  AdminResetLinkDocs,
  AdminTagDocs,
  AdminUnbanUserDocs,
} from './admin.swagger'
import { ServerAdmin } from './server-admin.decorator'

@AdminTagDocs()
@ServerAdmin()
@Controller('admin/users')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @AdminListUsersDocs()
  @Get()
  list(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query)
  }

  @AdminBanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post(':id/ban')
  ban(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
    @Body() body: BanUserRequestDto,
  ) {
    return this.adminService.banUser(admin.id, id, body)
  }

  @AdminUnbanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post(':id/unban')
  unban(@CurrentUser() admin: AuthUser, @Param() { id }: AdminUserParamsDto) {
    return this.adminService.unbanUser(admin.id, id)
  }

  @AdminResetLinkDocs()
  @Post(':id/reset-link')
  createResetLink(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
  ) {
    return this.adminService.createResetLink(admin.id, id)
  }
}
