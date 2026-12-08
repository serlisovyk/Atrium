import {
  statusResponseSchema,
  type CreateStatusRequest,
  type StatusPositionRequest,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class StatusesService extends BaseService {
  create(slug: string, key: string, request: CreateStatusRequest) {
    return this.post(
      API_ROUTES.projectStatuses(slug, key),
      statusResponseSchema,
      request,
    )
  }

  update(slug: string, key: string, statusId: string, request: UpdateStatusRequest) {
    return this.patch(
      API_ROUTES.projectStatus(slug, key, statusId),
      statusResponseSchema,
      request,
    )
  }

  move(slug: string, key: string, statusId: string, request: StatusPositionRequest) {
    return this.patch(
      API_ROUTES.projectStatusPosition(slug, key, statusId),
      statusResponseSchema,
      request,
    )
  }

  remove(slug: string, key: string, statusId: string, moveTo: string | undefined) {
    return this.delete(
      API_ROUTES.projectStatus(slug, key, statusId),
      emptyResponseSchema,
      { params: { moveTo } },
    )
  }
}

export const statusesService = new StatusesService()
