import { z } from 'zod'
import { languageSchema, nameSchema, themeSchema } from '@/users/schemas'

export const updateAccountRequestSchema = z
  .object({
    name: nameSchema.optional(),
    language: languageSchema.optional(),
    theme: themeSchema.optional(),
  })
  .refine(({ name, language, theme }) =>
    [name, language, theme].some((value) => value !== undefined),
  )
