import {
  FIELD_ERROR_CODE,
  REQUIRED_MINIMUM_LENGTH,
  ZOD_EMAIL_FORMAT,
  ZOD_ISSUE_CODE,
  ZOD_STRING_ORIGIN,
} from '@/errors/constants'
import type { FieldErrorCode, FieldIssue } from '@/errors/types'

export function toFieldErrorCode(issue: FieldIssue): FieldErrorCode {
  const { origin, minimum, format } = issue

  switch (issue.code) {
    case ZOD_ISSUE_CODE.INVALID_TYPE:
      return FIELD_ERROR_CODE.REQUIRED
    case ZOD_ISSUE_CODE.TOO_BIG:
      return FIELD_ERROR_CODE.TOO_LONG
    case ZOD_ISSUE_CODE.TOO_SMALL: {
      const isEmptyString =
        origin === ZOD_STRING_ORIGIN && minimum === REQUIRED_MINIMUM_LENGTH

      if (isEmptyString) return FIELD_ERROR_CODE.REQUIRED

      return FIELD_ERROR_CODE.TOO_SHORT
    }
    case ZOD_ISSUE_CODE.INVALID_FORMAT: {
      if (format === ZOD_EMAIL_FORMAT) return FIELD_ERROR_CODE.INVALID_EMAIL

      return FIELD_ERROR_CODE.INVALID
    }
    case ZOD_ISSUE_CODE.CUSTOM:
      return FIELD_ERROR_CODE.MISMATCH
    default:
      return FIELD_ERROR_CODE.INVALID
  }
}
