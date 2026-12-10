import { SetMetadata } from '@nestjs/common'
import { IS_OPTIONAL_AUTH_KEY } from './auth.constants'

export function OptionalAuth() {
  return SetMetadata(IS_OPTIONAL_AUTH_KEY, true)
}
