import type { FORM_ERROR_KIND } from '../constants'

export type FormErrorKind = (typeof FORM_ERROR_KIND)[keyof typeof FORM_ERROR_KIND]
