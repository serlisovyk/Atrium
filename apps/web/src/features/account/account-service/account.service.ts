import { accountResponseSchema, type UpdateAccountRequest } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AccountService extends BaseService {
  getAccount() {
    return this.get(API_ROUTES.ACCOUNT, accountResponseSchema)
  }

  updateAccount(request: UpdateAccountRequest) {
    return this.patch(API_ROUTES.ACCOUNT, accountResponseSchema, request)
  }
}

export const accountService = new AccountService()
