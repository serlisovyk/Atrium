import { trashResponseSchema } from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class TrashService extends BaseService {
  list(slug: string, key: string, page: number) {
    return this.get(API_ROUTES.projectTrash(slug, key), trashResponseSchema, {
      params: { page },
    })
  }

  purge(slug: string, key: string, number: number) {
    return this.delete(
      API_ROUTES.projectTrashTask(slug, key, number),
      emptyResponseSchema,
    )
  }

  empty(slug: string, key: string) {
    return this.delete(API_ROUTES.projectTrash(slug, key), emptyResponseSchema)
  }
}

export const trashService = new TrashService()
