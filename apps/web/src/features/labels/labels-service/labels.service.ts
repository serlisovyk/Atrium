import { labelsResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class LabelsService extends BaseService {
  list(slug: string, key: string) {
    return this.get(API_ROUTES.projectLabels(slug, key), labelsResponseSchema)
  }
}

export const labelsService = new LabelsService()
