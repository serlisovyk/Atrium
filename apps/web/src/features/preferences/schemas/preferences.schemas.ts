import { z } from 'zod'
import { THEMES } from '../constants'

export const storedTextSchema = z.string()

export const storedThemeSchema = z.object({ theme: z.enum(THEMES) })
