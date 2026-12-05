import { Controller, Get, Query } from '@nestjs/common'
import { AdminUsersQueryDto } from './admin.dto'
import { AdminService } from './admin.service'
import { AdminListUsersDocs, AdminTagDocs } from './admin.swagger'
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
}
