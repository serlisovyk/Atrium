import { ERROR_CODE } from '@atrium/shared'
import { FORM_ERROR_KIND } from '../../constants'
import type { FormErrorKind } from '../../types'

export function toFormErrorKind(code: string | undefined): FormErrorKind {
  switch (code) {
    case ERROR_CODE.INVALID_CREDENTIALS:
      return FORM_ERROR_KIND.INVALID_CREDENTIALS
    case ERROR_CODE.TOO_MANY_REQUESTS:
      return FORM_ERROR_KIND.TOO_MANY_REQUESTS
    default:
      return FORM_ERROR_KIND.GENERAL
  }
}
