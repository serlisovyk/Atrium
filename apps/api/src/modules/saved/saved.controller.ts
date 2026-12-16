import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { SavedService } from './saved.service'
import {
  SavedProjectParamsDto,
  SavedQueryDto,
  SavedTaskParamsDto,
} from './saved.dto'
import {
  SavedListDocs,
  SavedRemoveProjectDocs,
  SavedRemoveTaskDocs,
  SavedSaveProjectDocs,
  SavedSaveTaskDocs,
  SavedTagDocs,
} from './saved.swagger'

@SavedTagDocs()
@Controller('saved')
export class SavedController {
  constructor(private readonly savedService: SavedService) {}

  @SavedListDocs()
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: SavedQueryDto) {
    return this.savedService.list(user.id, query)
  }

  @SavedSaveTaskDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('tasks/:taskId')
  saveTask(@CurrentUser() user: AuthUser, @Param() { taskId }: SavedTaskParamsDto) {
    return this.savedService.saveTask(user.id, taskId)
  }

  @SavedRemoveTaskDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('tasks/:taskId')
  removeTask(
    @CurrentUser() user: AuthUser,
    @Param() { taskId }: SavedTaskParamsDto,
  ) {
    return this.savedService.removeTask(user.id, taskId)
  }

  @SavedSaveProjectDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('projects/:projectId')
  saveProject(
    @CurrentUser() user: AuthUser,
    @Param() { projectId }: SavedProjectParamsDto,
  ) {
    return this.savedService.saveProject(user.id, projectId)
  }

  @SavedRemoveProjectDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('projects/:projectId')
  removeProject(
    @CurrentUser() user: AuthUser,
    @Param() { projectId }: SavedProjectParamsDto,
  ) {
    return this.savedService.removeProject(user.id, projectId)
  }
}
