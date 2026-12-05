import {
  authResponseSchema,
  meResponseSchema,
  type LoginRequest,
  type RegisterRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema, refreshAccessToken } from '@shared/api'

class AuthService extends BaseService {
  login(request: LoginRequest) {
    return this.post('/auth/login', authResponseSchema, request)
  }

  register(request: RegisterRequest) {
    return this.post('/auth/register', authResponseSchema, request)
  }

  refresh() {
    return refreshAccessToken()
  }

  logout() {
    return this.post('/auth/logout', emptyResponseSchema)
  }

  me() {
    return this.get('/auth/me', meResponseSchema)
  }
}

export const authService = new AuthService()
