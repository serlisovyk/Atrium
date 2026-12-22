import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import { getMcpUserId } from '@modules/identity/mcp'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { BoardService } from './board.service'
import { BoardGetTool } from './board.tools'
import { toBoardSummary } from './board.utils'
import type { GetBoardToolInput } from './board.types'

@Injectable()
export class BoardMcp {
  constructor(
    private readonly boardService: BoardService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  @BoardGetTool()
  async getBoard(input: GetBoardToolInput, mcpContext: McpContext) {
    const { slug, key, sprint } = input
    const userId = getMcpUserId(mcpContext)

    const context = await this.workspaceAccessService.resolveMember(userId, slug)

    const board = await this.boardService.board(context, userId, key, { sprint })

    return toBoardSummary(board)
  }
}
