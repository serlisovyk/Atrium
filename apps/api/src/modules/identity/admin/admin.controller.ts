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
import { AuditEventsQueryDto } from '@modules/audit'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { AdminService } from './admin.service'
import {
  AdminUserParamsDto,
  AdminUsersQueryDto,
  BanUserRequestDto,
} from './admin.dto'
import { ServerAdmin } from './server-admin.decorator'
import {
  AdminBanUserDocs,
  AdminListAuditDocs,
  AdminListUsersDocs,
  AdminResetLinkDocs,
  AdminTagDocs,
  AdminUnbanUserDocs,
} from './admin.swagger'

@AdminTagDocs()
@ServerAdmin()
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @AdminListUsersDocs()
  @Get('users')
  list(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query)
  }

  @AdminListAuditDocs()
  @Get('audit')
  listAudit(@Query() query: AuditEventsQueryDto) {
    return this.adminService.listAudit(query)
  }

  @AdminBanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post('users/:id/ban')
  ban(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
    @Body() body: BanUserRequestDto,
  ) {
    return this.adminService.banUser(admin.id, id, body)
  }

  @AdminUnbanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post('users/:id/unban')
  unban(@CurrentUser() admin: AuthUser, @Param() { id }: AdminUserParamsDto) {
    return this.adminService.unbanUser(admin.id, id)
  }

  @AdminResetLinkDocs()
  @Post('users/:id/reset-link')
  createResetLink(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
  ) {
    return this.adminService.createResetLink(admin.id, id)
  }
}
