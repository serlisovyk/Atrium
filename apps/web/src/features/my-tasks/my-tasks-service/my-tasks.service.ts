import { myTasksResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class MyTasksService extends BaseService {
  list(slug: string) {
    return this.get(API_ROUTES.myTasks(slug), myTasksResponseSchema)
  }
}

export const myTasksService = new MyTasksService()
