import { z } from 'zod'
import { FIELD_ERROR_CODE } from '@/errors/constants'

export const fieldErrorsSchema = z.record(z.string(), z.enum(FIELD_ERROR_CODE))
