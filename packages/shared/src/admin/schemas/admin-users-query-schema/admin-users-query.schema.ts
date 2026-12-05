import { z } from 'zod'
import {
  ADMIN_USERS_PAGE_MAX,
  ADMIN_USERS_PAGE_SIZE_DEFAULT,
  ADMIN_USERS_PAGE_SIZE_MAX,
  ADMIN_USERS_SEARCH_MAX_LENGTH,
} from '@/admin/constants'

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
