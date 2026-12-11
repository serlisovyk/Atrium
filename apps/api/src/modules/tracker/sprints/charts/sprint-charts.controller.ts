import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { SprintParamsDto, SprintsParamsDto } from '../sprints.dto'
import { SprintChartsService } from './sprint-charts.service'
import { BurndownQueryDto } from './sprint-charts.dto'
import {
  SprintChartsBurndownDocs,
  SprintChartsTagDocs,
  SprintChartsVelocityDocs,
} from './sprint-charts.swagger'

@SprintChartsTagDocs()
@Controller('workspaces/:slug/projects/:key/sprints')
export class SprintChartsController {
  constructor(private readonly sprintChartsService: SprintChartsService) {}

  @SprintChartsVelocityDocs()
  @WorkspaceMember()
  @Get('velocity')
  velocity(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: SprintsParamsDto,
  ) {
    return this.sprintChartsService.velocity(context, user.id, key)
  }

  @SprintChartsBurndownDocs()
  @WorkspaceMember()
  @Get(':id/burndown')
  burndown(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintParamsDto,
    @Query() query: BurndownQueryDto,
  ) {
    const { key, id } = params

    return this.sprintChartsService.burndown(context, user.id, key, id, query)
  }
}
