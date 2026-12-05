import { z } from 'zod'
import { LANGUAGES } from '@/users/constants'

export const languageSchema = z.enum(LANGUAGES)
