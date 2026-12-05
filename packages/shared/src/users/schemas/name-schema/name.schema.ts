import { z } from 'zod'
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '@/users/constants'

export const nameSchema = z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH)
