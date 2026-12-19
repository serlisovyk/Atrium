import {
  memberResponseSchema,
  membersResponseSchema,
  projectMembersResponseSchema,
  workspaceResponseSchema,
  type TransferWorkspaceRequest,
  type UpdateMemberRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class MembersService extends BaseService {
  list(slug: string) {
    return this.get(API_ROUTES.members(slug), membersResponseSchema)
  }

  listOfProject(slug: string, key: string, query: string, cursor?: string) {
    return this.get(
      API_ROUTES.projectMembers(slug, key),
      projectMembersResponseSchema,
      { params: { query: query || undefined, cursor } },
    )
  }

  changeRole(slug: string, userId: string, request: UpdateMemberRequest) {
    return this.patch(API_ROUTES.member(slug, userId), memberResponseSchema, request)
  }

  remove(slug: string, userId: string) {
    return this.delete(API_ROUTES.member(slug, userId), emptyResponseSchema)
  }

  transfer(slug: string, request: TransferWorkspaceRequest) {
    return this.post(API_ROUTES.transfer(slug), workspaceResponseSchema, request)
  }

  leave(slug: string) {
    return this.delete(API_ROUTES.ownMember(slug), emptyResponseSchema)
  }
}

export const membersService = new MembersService()
