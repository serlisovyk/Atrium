import {
  acceptInviteResponseSchema,
  createInviteResponseSchema,
  invitePreviewResponseSchema,
  invitesResponseSchema,
  type CreateInviteRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class InvitesService extends BaseService {
  list(slug: string, page: number) {
    return this.get(API_ROUTES.invites(slug), invitesResponseSchema, {
      params: { page },
    })
  }

  create(slug: string, request: CreateInviteRequest) {
    return this.post(API_ROUTES.invites(slug), createInviteResponseSchema, request)
  }

  preview(token: string) {
    return this.get(API_ROUTES.inviteLink(token), invitePreviewResponseSchema)
  }

  accept(token: string) {
    return this.post(API_ROUTES.acceptInvite(token), acceptInviteResponseSchema)
  }

  revoke(slug: string, inviteId: string) {
    return this.delete(API_ROUTES.invite(slug, inviteId), emptyResponseSchema)
  }
}

export const invitesService = new InvitesService()
