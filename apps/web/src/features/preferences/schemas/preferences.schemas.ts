import { z } from 'zod'
import { THEMES } from '../constants'

export const storedThemeSchema = z.object({ theme: z.enum(THEMES) })
