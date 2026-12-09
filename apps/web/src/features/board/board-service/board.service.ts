import { boardResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class BoardService extends BaseService {
  read(slug: string, key: string) {
    return this.get(API_ROUTES.projectBoard(slug, key), boardResponseSchema)
  }
}

export const boardService = new BoardService()
