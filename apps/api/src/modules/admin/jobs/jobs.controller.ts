import { Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { ServerAdmin } from '../server-admin.decorator'
import { JobsService } from './jobs.service'
import { AdminJobParamsDto } from './jobs.dto'
import { AdminListJobsDocs, AdminRunJobDocs, JobsTagDocs } from './jobs.swagger'

@JobsTagDocs()
@ServerAdmin()
@Controller('admin/jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @AdminListJobsDocs()
  @Get()
  list() {
    return this.jobsService.list()
  }

  @AdminRunJobDocs()
  @HttpCode(HttpStatus.ACCEPTED)
  @Post(':name/run')
  run(@CurrentUser() admin: AuthUser, @Param() { name }: AdminJobParamsDto) {
    return this.jobsService.run(admin.id, name)
  }
}
