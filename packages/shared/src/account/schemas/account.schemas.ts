import { z } from 'zod'
import { passwordSchema } from '@/auth/schemas'
import {
  languageSchema,
  nameSchema,
  textSizeSchema,
  themeSchema,
  userSchema,
} from '@/users/schemas'

export const accountResponseSchema = z.object({
  user: userSchema,
})

export const updateAccountRequestSchema = z
  .object({
    name: nameSchema.optional(),
    language: languageSchema.optional(),
    theme: themeSchema.optional(),
    textSize: textSizeSchema.optional(),
    highContrast: z.boolean().optional(),
    underlineLinks: z.boolean().optional(),
    reduceMotion: z.boolean().optional(),
  })
  .refine((changes) =>
    Object.values<unknown>(changes).some((value) => value !== undefined),
  )

export const setAvatarRequestSchema = z.object({ fileId: z.uuid() })

export const deleteAccountRequestSchema = z.object({
  currentPassword: passwordSchema,
})

export const ownedWorkspacesDetailsSchema = z.object({
  workspaces: z.array(z.object({ slug: z.string(), name: z.string() })),
})
