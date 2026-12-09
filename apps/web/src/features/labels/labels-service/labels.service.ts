import {
  labelResponseSchema,
  labelsResponseSchema,
  type CreateLabelRequest,
  type UpdateLabelRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class LabelsService extends BaseService {
  list(slug: string, key: string) {
    return this.get(API_ROUTES.projectLabels(slug, key), labelsResponseSchema)
  }

  create(slug: string, key: string, request: CreateLabelRequest) {
    return this.post(
      API_ROUTES.projectLabels(slug, key),
      labelResponseSchema,
      request,
    )
  }

  update(slug: string, key: string, labelId: string, request: UpdateLabelRequest) {
    return this.patch(
      API_ROUTES.projectLabel(slug, key, labelId),
      labelResponseSchema,
      request,
    )
  }

  remove(slug: string, key: string, labelId: string) {
    return this.delete(
      API_ROUTES.projectLabel(slug, key, labelId),
      emptyResponseSchema,
    )
  }
}

export const labelsService = new LabelsService()
