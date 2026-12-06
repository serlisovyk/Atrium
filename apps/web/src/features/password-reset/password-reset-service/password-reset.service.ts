import {
  passwordResetStatusResponseSchema,
  type ResetPasswordRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class PasswordResetService extends BaseService {
  check(token: string) {
    return this.get(
      API_ROUTES.passwordReset(token),
      passwordResetStatusResponseSchema,
    )
  }

  reset(token: string, request: ResetPasswordRequest) {
    return this.post(API_ROUTES.passwordReset(token), emptyResponseSchema, request)
  }
}

export const passwordResetService = new PasswordResetService()
