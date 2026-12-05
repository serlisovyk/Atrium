import { z } from 'zod'
import { EMAIL_MAX_LENGTH } from '@/users/constants'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(EMAIL_MAX_LENGTH))
