import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TimeReportService } from './time-report.service'
import {
  SprintTimeReportParamsDto,
  SprintTimeReportQueryDto,
  TimeReportParamsDto,
  TimeReportQueryDto,
} from './time-report.dto'
import {
  PeriodTimeReportDocs,
  SprintTimeReportDocs,
  TimeReportTagDocs,
} from './time-report.swagger'

@TimeReportTagDocs()
@Controller('workspaces/:slug/projects/:key')
export class TimeReportController {
  constructor(private readonly timeReportService: TimeReportService) {}

  @SprintTimeReportDocs()
  @WorkspaceMember()
  @Get('sprints/:id/time-report')
  ofSprint(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintTimeReportParamsDto,
    @Query() query: SprintTimeReportQueryDto,
  ) {
    const { key, id } = params

    return this.timeReportService.ofSprint(context, user.id, key, id, query)
  }

  @PeriodTimeReportDocs()
  @WorkspaceMember()
  @Get('time-report')
  ofPeriod(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TimeReportParamsDto,
    @Query() query: TimeReportQueryDto,
  ) {
    return this.timeReportService.ofPeriod(context, user.id, key, query)
  }
}
