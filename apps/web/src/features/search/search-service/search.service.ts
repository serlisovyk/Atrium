import { searchResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class SearchService extends BaseService {
  search(slug: string, searchTerm: string, signal?: AbortSignal) {
    return this.get(API_ROUTES.workspaceSearch(slug), searchResponseSchema, {
      params: { q: searchTerm },
      signal,
    })
  }
}

export const searchService = new SearchService()
