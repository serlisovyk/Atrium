import {
  projectGuestResponseSchema,
  projectGuestsResponseSchema,
  projectResponseSchema,
  projectsResponseSchema,
  type AddProjectGuestRequest,
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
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

  createSample(slug: string) {
    return this.post(API_ROUTES.sampleProject(slug), projectResponseSchema)
  }

  update(slug: string, key: string, request: UpdateProjectRequest) {
    return this.patch(API_ROUTES.project(slug, key), projectResponseSchema, request)
  }

  archive(slug: string, key: string) {
    return this.post(API_ROUTES.archiveProject(slug, key), projectResponseSchema)
  }

  restore(slug: string, key: string) {
    return this.post(API_ROUTES.restoreProject(slug, key), projectResponseSchema)
  }

  remove(slug: string, key: string, request: DeleteProjectRequest) {
    return this.delete(API_ROUTES.project(slug, key), emptyResponseSchema, {
      data: request,
    })
  }

  setIcon(slug: string, key: string, fileId: string) {
    return this.put(API_ROUTES.projectIcon(slug, key), projectResponseSchema, {
      fileId,
    })
  }

  removeIcon(slug: string, key: string) {
    return this.delete(API_ROUTES.projectIcon(slug, key), emptyResponseSchema)
  }

  listGuests(slug: string, key: string) {
    return this.get(API_ROUTES.projectGuests(slug, key), projectGuestsResponseSchema)
  }

  addGuest(slug: string, key: string, request: AddProjectGuestRequest) {
    return this.post(
      API_ROUTES.projectGuests(slug, key),
      projectGuestResponseSchema,
      request,
    )
  }

  removeGuest(slug: string, key: string, userId: string) {
    return this.delete(
      API_ROUTES.projectGuest(slug, key, userId),
      emptyResponseSchema,
    )
  }
}

export const projectsService = new ProjectsService()
