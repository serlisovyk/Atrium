import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import {
  ADMIN_USERS_PAGE_SIZE_DEFAULT,
  ADMIN_USERS_SEARCH_MAX_LENGTH,
  BAN_REASON_MAX_LENGTH,
  BAN_REASON_MIN_LENGTH,
} from '@/admin/constants'
import { createPageQuerySchema, pageMetaSchema } from '@/pagination/schemas'

export const adminUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  avatarUrl: userSchema.shape.avatarUrl,
  createdAt: z.iso.datetime(),
  bannedAt: z.iso.datetime().nullable(),
  banReason: z.string().nullable(),
})

export const adminUserParamsSchema = z.object({ id: z.uuid() })

export const adminUserResponseSchema = z.object({ user: adminUserSchema })

export const adminUsersQuerySchema = createPageQuerySchema(
  ADMIN_USERS_PAGE_SIZE_DEFAULT,
).extend({
  searchTerm: z
    .string()
    .trim()
    .max(ADMIN_USERS_SEARCH_MAX_LENGTH)
    .transform((text) => text || undefined)
    .optional(),
})

export const adminUsersResponseSchema = pageMetaSchema.extend({
  users: z.array(adminUserSchema),
})

export const banUserRequestSchema = z.object({
  reason: z.string().trim().min(BAN_REASON_MIN_LENGTH).max(BAN_REASON_MAX_LENGTH),
})
