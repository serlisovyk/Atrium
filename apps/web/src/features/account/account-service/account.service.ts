import {
  accountResponseSchema,
  type ChangePasswordRequest,
  type UpdateAccountRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AccountService extends BaseService {
  getAccount() {
    return this.get(API_ROUTES.ACCOUNT, accountResponseSchema)
  }

  updateAccount(request: UpdateAccountRequest) {
    return this.patch(API_ROUTES.ACCOUNT, accountResponseSchema, request)
  }

  setAvatar(fileId: string) {
    return this.put(API_ROUTES.AVATAR, accountResponseSchema, { fileId })
  }

  removeAvatar() {
    return this.delete(API_ROUTES.AVATAR, emptyResponseSchema)
  }

  changePassword(request: ChangePasswordRequest) {
    return this.post(API_ROUTES.PASSWORD, emptyResponseSchema, request)
  }
}

export const accountService = new AccountService()
