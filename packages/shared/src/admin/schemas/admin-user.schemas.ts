import { z } from 'zod'
import {
  ADMIN_USERS_PAGE_MAX,
  ADMIN_USERS_PAGE_SIZE_DEFAULT,
  ADMIN_USERS_PAGE_SIZE_MAX,
  ADMIN_USERS_SEARCH_MAX_LENGTH,
  BAN_REASON_MAX_LENGTH,
  BAN_REASON_MIN_LENGTH,
} from '@/admin/constants'

export const adminUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  bannedAt: z.iso.datetime().nullable(),
  banReason: z.string().nullable(),
})

export const adminUserParamsSchema = z.object({ id: z.uuid() })

export const adminUserResponseSchema = z.object({ user: adminUserSchema })

export const adminUsersQuerySchema = z.object({
  searchTerm: z
    .string()
    .trim()
    .max(ADMIN_USERS_SEARCH_MAX_LENGTH)
    .transform((text) => text || undefined)
    .optional(),
  page: z.coerce.number().int().min(1).max(ADMIN_USERS_PAGE_MAX).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(ADMIN_USERS_PAGE_SIZE_MAX)
    .default(ADMIN_USERS_PAGE_SIZE_DEFAULT),
})

export const adminUsersResponseSchema = z.object({
  users: z.array(adminUserSchema),
  total: z.number().int().min(0),
  page: z.number().int(),
  pageSize: z.number().int(),
})

export const banUserRequestSchema = z.object({
  reason: z.string().trim().min(BAN_REASON_MIN_LENGTH).max(BAN_REASON_MAX_LENGTH),
})
