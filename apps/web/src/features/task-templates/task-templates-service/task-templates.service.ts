import {
  taskTemplateResponseSchema,
  type CreateTaskTemplateRequest,
  type UpdateTaskTemplateRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class TaskTemplatesService extends BaseService {
  create(slug: string, key: string, request: CreateTaskTemplateRequest) {
    return this.post(
      API_ROUTES.projectTaskTemplates(slug, key),
      taskTemplateResponseSchema,
      request,
    )
  }

  update(
    slug: string,
    key: string,
    templateId: string,
    request: UpdateTaskTemplateRequest,
  ) {
    return this.patch(
      API_ROUTES.projectTaskTemplate(slug, key, templateId),
      taskTemplateResponseSchema,
      request,
    )
  }

  remove(slug: string, key: string, templateId: string) {
    return this.delete(
      API_ROUTES.projectTaskTemplate(slug, key, templateId),
      emptyResponseSchema,
    )
  }
}

export const taskTemplatesService = new TaskTemplatesService()
