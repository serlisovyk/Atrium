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
import { LabelsService } from './labels.service'
import {
  CreateLabelRequestDto,
  LabelParamsDto,
  LabelsParamsDto,
  UpdateLabelRequestDto,
} from './labels.dto'
import {
  LabelsCreateDocs,
  LabelsDeleteDocs,
  LabelsListDocs,
  LabelsTagDocs,
  LabelsUpdateDocs,
} from './labels.swagger'
import { LABEL_EDITOR_ROLES } from './labels.constants'

@LabelsTagDocs()
@Controller('workspaces/:slug/projects/:key/labels')
export class LabelsController {
  constructor(private readonly labelsService: LabelsService) {}

  @LabelsListDocs()
  @WorkspaceMember()
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: LabelsParamsDto,
  ) {
    return this.labelsService.list(context, user.id, key)
  }

  @LabelsCreateDocs()
  @WorkspaceMember(...LABEL_EDITOR_ROLES)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: LabelsParamsDto,
    @Body() body: CreateLabelRequestDto,
  ) {
    return this.labelsService.create(context, user.id, key, body)
  }

  @LabelsUpdateDocs()
  @WorkspaceMember(...LABEL_EDITOR_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: LabelParamsDto,
    @Body() body: UpdateLabelRequestDto,
  ) {
    const { key, id } = params

    return this.labelsService.update(context, user.id, key, id, body)
  }

  @LabelsDeleteDocs()
  @WorkspaceMember(...LABEL_EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() params: LabelParamsDto,
  ) {
    const { key, id } = params

    return this.labelsService.remove(context, user.id, key, id)
  }
}
