import { z } from 'zod'
import { textSizeSchema } from '@atrium/shared'
import { DEFAULT_ACCESSIBILITY, THEMES } from '../constants'

export const storedThemeSchema = z.object({ theme: z.enum(THEMES) })

export const storedAccessibilitySchema = z.object({
  textSize: textSizeSchema.catch(DEFAULT_ACCESSIBILITY.textSize),
  highContrast: z.boolean().catch(DEFAULT_ACCESSIBILITY.highContrast),
  underlineLinks: z.boolean().catch(DEFAULT_ACCESSIBILITY.underlineLinks),
  reduceMotion: z.boolean().catch(DEFAULT_ACCESSIBILITY.reduceMotion),
})
