import type { z } from 'zod'
import type { languageSchema, textSizeSchema, userSchema } from '@/users/schemas'

export type User = z.infer<typeof userSchema>

export type Language = z.infer<typeof languageSchema>

export type TextSize = z.infer<typeof textSizeSchema>
