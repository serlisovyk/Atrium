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
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WORKSPACE_EDITOR_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { StatusesRemovalService } from './statuses-removal.service'
import { StatusesService } from './statuses.service'
import {
  CreateStatusRequestDto,
  DeleteStatusQueryDto,
  StatusesParamsDto,
  StatusParamsDto,
  StatusPositionRequestDto,
  UpdateStatusRequestDto,
} from './statuses.dto'
import {
  StatusesCreateDocs,
  StatusesDeleteDocs,
  StatusesListDocs,
  StatusesMoveDocs,
  StatusesTagDocs,
  StatusesUpdateDocs,
} from './statuses.swagger'

@StatusesTagDocs()
@Controller('workspaces/:slug/projects/:key/statuses')
export class StatusesController {
  constructor(
    private readonly statusesService: StatusesService,
    private readonly statusesRemovalService: StatusesRemovalService,
  ) {}

  @StatusesListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: StatusesParamsDto,
  ) {
    return this.statusesService.list(context, user.id, key)
  }

  @StatusesCreateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: StatusesParamsDto,
    @Body() body: CreateStatusRequestDto,
  ) {
    return this.statusesService.create(context, user.id, key, body)
  }

  @StatusesUpdateDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: StatusParamsDto,
    @Body() body: UpdateStatusRequestDto,
  ) {
    const { key, id } = params

    return this.statusesService.change(context, user.id, key, id, body)
  }

  @StatusesMoveDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @Patch(':id/position')
  move(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: StatusParamsDto,
    @Body() body: StatusPositionRequestDto,
  ) {
    const { key, id } = params

    return this.statusesService.move(context, user.id, key, id, body)
  }

  @StatusesDeleteDocs()
  @WorkspaceMember(...WORKSPACE_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: StatusParamsDto,
    @Query() { moveTo }: DeleteStatusQueryDto,
  ) {
    const { key, id } = params

    return this.statusesRemovalService.remove(context, user.id, key, id, moveTo)
  }
}
