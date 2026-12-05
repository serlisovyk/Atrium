import {
  workspaceResponseSchema,
  workspacesResponseSchema,
  type CreateWorkspaceRequest,
  type UpdateWorkspaceRequest,
} from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class WorkspacesService extends BaseService {
  list() {
    return this.get(API_ROUTES.WORKSPACES, workspacesResponseSchema)
  }

  open(slug: string) {
    return this.get(API_ROUTES.workspace(slug), workspaceResponseSchema)
  }

  create(request: CreateWorkspaceRequest) {
    return this.post(API_ROUTES.WORKSPACES, workspaceResponseSchema, request)
  }

  update(slug: string, request: UpdateWorkspaceRequest) {
    return this.patch(API_ROUTES.workspace(slug), workspaceResponseSchema, request)
  }
}

export const workspacesService = new WorkspacesService()
