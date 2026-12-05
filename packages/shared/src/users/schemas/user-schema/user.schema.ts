import { z } from 'zod'
import { languageSchema } from '../language-schema'
import { themeSchema } from '../theme-schema'

export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  language: languageSchema,
  theme: themeSchema,
})
