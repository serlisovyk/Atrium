import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class WatchingService extends BaseService {
  watch(slug: string, key: string, number: number) {
    return this.put(
      API_ROUTES.projectTaskWatch(slug, key, number),
      emptyResponseSchema,
    )
  }

  unwatch(slug: string, key: string, number: number) {
    return this.delete(
      API_ROUTES.projectTaskWatch(slug, key, number),
      emptyResponseSchema,
    )
  }
}

export const watchingService = new WatchingService()
