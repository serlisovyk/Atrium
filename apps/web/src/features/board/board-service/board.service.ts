import {
  boardResponseSchema,
  taskResponseSchema,
  type MoveTaskRequest,
} from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class BoardService extends BaseService {
  read(slug: string, key: string, sprint?: string) {
    return this.get(API_ROUTES.projectBoard(slug, key), boardResponseSchema, {
      params: { sprint },
    })
  }

  move(slug: string, key: string, number: number, request: MoveTaskRequest) {
    return this.post(
      API_ROUTES.projectTaskMove(slug, key, number),
      taskResponseSchema,
      request,
    )
  }
}

export const boardService = new BoardService()
