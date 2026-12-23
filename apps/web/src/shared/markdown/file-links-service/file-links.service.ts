import { fileLinksResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class FileLinksService extends BaseService {
  listLinks(slug: string, ids: readonly string[]) {
    const url = API_ROUTES.workspaceFileLinks(slug)

    return this.post(url, fileLinksResponseSchema, { ids })
  }
}

export const fileLinksService = new FileLinksService()
