import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { ProjectAnalyticsService } from './project-analytics.service'
import { ProjectWorkloadService } from './project-workload.service'
import {
  ProjectAnalyticsParamsDto,
  ProjectAnalyticsQueryDto,
} from './project-analytics.dto'
import {
  ProjectAnalyticsDocs,
  ProjectAnalyticsTagDocs,
  ProjectWorkloadDocs,
} from './project-analytics.swagger'

@ProjectAnalyticsTagDocs()
@Controller('workspaces/:slug/projects/:key/analytics')
export class ProjectAnalyticsController {
  constructor(
    private readonly projectAnalyticsService: ProjectAnalyticsService,
    private readonly projectWorkloadService: ProjectWorkloadService,
  ) {}

  @ProjectAnalyticsDocs()
  @WorkspaceMember()
  @Get()
  summarize(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectAnalyticsParamsDto,
    @Query() query: ProjectAnalyticsQueryDto,
  ) {
    return this.projectAnalyticsService.summarize(context, user.id, key, query)
  }

  @ProjectWorkloadDocs()
  @WorkspaceMember()
  @Get('workload')
  workload(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: ProjectAnalyticsParamsDto,
    @Query() query: ProjectAnalyticsQueryDto,
  ) {
    return this.projectWorkloadService.findWorkload(context, user.id, key, query)
  }
}
