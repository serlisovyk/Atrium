import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { SprintsLifecycleService } from './sprints-lifecycle.service'
import { SprintsService } from './sprints.service'
import {
  CompleteSprintRequestDto,
  CreateSprintRequestDto,
  SprintParamsDto,
  SprintsParamsDto,
  UpdateSprintRequestDto,
} from './sprints.dto'
import {
  SprintsCompleteDocs,
  SprintsCreateDocs,
  SprintsDeleteDocs,
  SprintsListDocs,
  SprintsStartDocs,
  SprintsTagDocs,
  SprintsUpdateDocs,
} from './sprints.swagger'
import { SPRINT_EDITOR_ROLES } from './sprints.constants'

@SprintsTagDocs()
@Controller('workspaces/:slug/projects/:key/sprints')
export class SprintsController {
  constructor(
    private readonly sprintsService: SprintsService,
    private readonly sprintsLifecycleService: SprintsLifecycleService,
  ) {}

  @SprintsListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: SprintsParamsDto,
  ) {
    return this.sprintsService.list(context, user.id, key)
  }

  @SprintsCreateDocs()
  @WorkspaceMember(...SPRINT_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: SprintsParamsDto,
    @Body() body: CreateSprintRequestDto,
  ) {
    return this.sprintsService.create(context, user.id, key, body)
  }

  @SprintsUpdateDocs()
  @WorkspaceMember(...SPRINT_EDITOR_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintParamsDto,
    @Body() body: UpdateSprintRequestDto,
  ) {
    const { key, id } = params

    return this.sprintsService.change(context, user.id, key, id, body)
  }

  @SprintsStartDocs()
  @WorkspaceMember(...SPRINT_EDITOR_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post(':id/start')
  start(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintParamsDto,
  ) {
    const { key, id } = params

    return this.sprintsLifecycleService.start(context, user.id, key, id)
  }

  @SprintsCompleteDocs()
  @WorkspaceMember(...SPRINT_EDITOR_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post(':id/complete')
  complete(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintParamsDto,
    @Body() body: CompleteSprintRequestDto,
  ) {
    const { key, id } = params

    return this.sprintsLifecycleService.complete(context, user.id, key, id, body)
  }

  @SprintsDeleteDocs()
  @WorkspaceMember(...SPRINT_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: SprintParamsDto,
  ) {
    const { key, id } = params

    return this.sprintsService.remove(context, user.id, key, id)
  }
}
