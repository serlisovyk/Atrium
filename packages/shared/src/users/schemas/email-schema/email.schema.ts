import { z } from 'zod'
import { EMAIL_MAX_LENGTH, EMAIL_MIN_LENGTH } from '@/users/constants'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(EMAIL_MIN_LENGTH)
  .pipe(z.email().max(EMAIL_MAX_LENGTH))
