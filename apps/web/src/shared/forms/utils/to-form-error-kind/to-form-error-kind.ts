import { ERROR_CODE } from '@atrium/shared'
import { FORM_ERROR_KIND } from '../../constants'
import type { FormErrorKind } from '../../types'

export function toFormErrorKind(code: string | undefined): FormErrorKind {
  switch (code) {
    case ERROR_CODE.INVALID_CREDENTIALS:
      return FORM_ERROR_KIND.INVALID_CREDENTIALS
    case ERROR_CODE.TOO_MANY_REQUESTS:
      return FORM_ERROR_KIND.TOO_MANY_REQUESTS
    case ERROR_CODE.PROJECT_ARCHIVED:
      return FORM_ERROR_KIND.PROJECT_ARCHIVED
    case ERROR_CODE.NOT_A_GUEST:
      return FORM_ERROR_KIND.NOT_A_GUEST
    default:
      return FORM_ERROR_KIND.GENERAL
  }
}
