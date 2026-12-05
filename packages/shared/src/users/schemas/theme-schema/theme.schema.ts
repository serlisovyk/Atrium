import { z } from 'zod'
import { THEMES } from '@/users/constants'

export const themeSchema = z.enum(THEMES)
