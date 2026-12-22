import { z } from 'zod'
import {
  EMAIL_MAX_LENGTH,
  EMAIL_MIN_LENGTH,
  LANGUAGES,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  TEXT_SIZES,
  THEMES,
} from '@/users/constants'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(EMAIL_MIN_LENGTH)
  .pipe(z.email().max(EMAIL_MAX_LENGTH))

export const nameSchema = z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH)

export const languageSchema = z.enum(LANGUAGES)

export const themeSchema = z.enum(THEMES)

export const textSizeSchema = z.enum(TEXT_SIZES)

export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  language: languageSchema,
  theme: themeSchema,
  textSize: textSizeSchema,
  highContrast: z.boolean(),
  underlineLinks: z.boolean(),
  reduceMotion: z.boolean(),
  avatarUrl: z.url().nullable(),
})
