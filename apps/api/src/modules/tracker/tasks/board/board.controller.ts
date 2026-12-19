import { Controller, Get, Param, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TasksParamsDto } from '../tasks.dto'
import { TasksTagDocs } from '../tasks.swagger'
import { BoardService } from './board.service'
import { BoardQueryDto } from './board.dto'
import { BoardReadDocs } from './board.swagger'

@TasksTagDocs()
@Controller('workspaces/:slug/projects/:key/board')
export class BoardController {
  constructor(private readonly boardService: BoardService) {}

  @BoardReadDocs()
  @WorkspaceMember()
  @Get()
  read(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { key }: TasksParamsDto,
    @Query() query: BoardQueryDto,
  ) {
    return this.boardService.board(context, user.id, key, query)
  }
}
