import {
  sprintResponseSchema,
  burndownResponseSchema,
  sprintsResponseSchema,
  velocityResponseSchema,
  type CompleteSprintRequest,
  type CreateSprintRequest,
  type UpdateSprintRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class SprintsService extends BaseService {
  list(slug: string, key: string) {
    return this.get(API_ROUTES.projectSprints(slug, key), sprintsResponseSchema)
  }

  create(slug: string, key: string, request: CreateSprintRequest) {
    return this.post(
      API_ROUTES.projectSprints(slug, key),
      sprintResponseSchema,
      request,
    )
  }

  update(slug: string, key: string, sprintId: string, request: UpdateSprintRequest) {
    return this.patch(
      API_ROUTES.projectSprint(slug, key, sprintId),
      sprintResponseSchema,
      request,
    )
  }

  start(slug: string, key: string, sprintId: string) {
    return this.post(
      API_ROUTES.projectSprintStart(slug, key, sprintId),
      sprintResponseSchema,
    )
  }

  complete(
    slug: string,
    key: string,
    sprintId: string,
    request: CompleteSprintRequest,
  ) {
    return this.post(
      API_ROUTES.projectSprintComplete(slug, key, sprintId),
      sprintResponseSchema,
      request,
    )
  }

  velocity(slug: string, key: string) {
    return this.get(
      API_ROUTES.projectSprintVelocity(slug, key),
      velocityResponseSchema,
    )
  }

  burndown(slug: string, key: string, sprintId: string, timeZone: string) {
    return this.get(
      API_ROUTES.projectSprintBurndown(slug, key, sprintId),
      burndownResponseSchema,
      { params: { timeZone } },
    )
  }

  remove(slug: string, key: string, sprintId: string) {
    return this.delete(
      API_ROUTES.projectSprint(slug, key, sprintId),
      emptyResponseSchema,
    )
  }
}

export const sprintsService = new SprintsService()
