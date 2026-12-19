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
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { AuditEventsQueryDto } from '@modules/platform/audit'
import { ServerAdmin } from '../server-admin.decorator'
import { AdminAccountsService } from './accounts.service'
import {
  AdminUserParamsDto,
  AdminUsersQueryDto,
  BanUserRequestDto,
} from './accounts.dto'
import {
  AdminBanUserDocs,
  AdminListAuditDocs,
  AdminListUsersDocs,
  AdminResetLinkDocs,
  AdminTagDocs,
  AdminUnbanUserDocs,
} from './accounts.swagger'

@AdminTagDocs()
@ServerAdmin()
@Controller('admin')
export class AdminAccountsController {
  constructor(private readonly adminAccountsService: AdminAccountsService) {}

  @AdminListUsersDocs()
  @Get('users')
  list(@Query() query: AdminUsersQueryDto) {
    return this.adminAccountsService.listUsers(query)
  }

  @AdminListAuditDocs()
  @Get('audit')
  listAudit(@Query() query: AuditEventsQueryDto) {
    return this.adminAccountsService.listAudit(query)
  }

  @AdminBanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post('users/:id/ban')
  ban(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
    @Body() body: BanUserRequestDto,
  ) {
    return this.adminAccountsService.banUser(admin.id, id, body)
  }

  @AdminUnbanUserDocs()
  @HttpCode(HttpStatus.OK)
  @Post('users/:id/unban')
  unban(@CurrentUser() admin: AuthUser, @Param() { id }: AdminUserParamsDto) {
    return this.adminAccountsService.unbanUser(admin.id, id)
  }

  @AdminResetLinkDocs()
  @Post('users/:id/reset-link')
  createResetLink(
    @CurrentUser() admin: AuthUser,
    @Param() { id }: AdminUserParamsDto,
  ) {
    return this.adminAccountsService.createResetLink(admin.id, id)
  }
}
