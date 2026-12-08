import {
  projectResponseSchema,
  projectsResponseSchema,
  type CreateProjectRequest,
} from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class ProjectsService extends BaseService {
  list(slug: string) {
    return this.get(API_ROUTES.projects(slug), projectsResponseSchema)
  }

  open(slug: string, key: string) {
    return this.get(API_ROUTES.project(slug, key), projectResponseSchema)
  }

  create(slug: string, request: CreateProjectRequest) {
    return this.post(API_ROUTES.projects(slug), projectResponseSchema, request)
  }
}

export const projectsService = new ProjectsService()
