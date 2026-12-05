import { membersResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class MembersService extends BaseService {
  list(slug: string) {
    return this.get(API_ROUTES.members(slug), membersResponseSchema)
  }
}

export const membersService = new MembersService()
