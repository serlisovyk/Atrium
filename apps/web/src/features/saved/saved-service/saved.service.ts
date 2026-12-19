import { savedResponseSchema, type SavedQuery } from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class SavedService extends BaseService {
  list(query: SavedQuery) {
    return this.get(API_ROUTES.SAVED, savedResponseSchema, { params: query })
  }

  saveTask(taskId: string) {
    return this.put(API_ROUTES.savedTask(taskId), emptyResponseSchema)
  }

  removeTask(taskId: string) {
    return this.delete(API_ROUTES.savedTask(taskId), emptyResponseSchema)
  }

  saveProject(projectId: string) {
    return this.put(API_ROUTES.savedProject(projectId), emptyResponseSchema)
  }

  removeProject(projectId: string) {
    return this.delete(API_ROUTES.savedProject(projectId), emptyResponseSchema)
  }
}

export const savedService = new SavedService()
