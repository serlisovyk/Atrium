import {
  authResponseSchema,
  meResponseSchema,
  type DeleteAccountRequest,
  type LoginRequest,
  type RegisterRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema, refreshAccessToken } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AuthService extends BaseService {
  login(request: LoginRequest) {
    return this.post(API_ROUTES.LOGIN, authResponseSchema, request)
  }

  register(request: RegisterRequest) {
    return this.post(API_ROUTES.REGISTER, authResponseSchema, request)
  }

  refresh() {
    return refreshAccessToken()
  }

  logoutAll() {
    return this.post(API_ROUTES.LOGOUT_ALL, emptyResponseSchema)
  }

  logout() {
    return this.post(API_ROUTES.LOGOUT, emptyResponseSchema)
  }

  deleteAccount(request: DeleteAccountRequest) {
    return this.delete(API_ROUTES.ACCOUNT, emptyResponseSchema, { data: request })
  }

  me() {
    return this.get(API_ROUTES.ME, meResponseSchema)
  }
}

export const authService = new AuthService()
