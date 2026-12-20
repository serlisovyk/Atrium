import { z } from 'zod'
import { ADMIN_USERS_SEARCH_MAX_LENGTH, LIST_PAGE_MAX } from '@atrium/shared'

export const adminUsersSearchSchema = z.object({
  searchTerm: z.coerce
    .string()
    .trim()
    .min(1)
    .max(ADMIN_USERS_SEARCH_MAX_LENGTH)
    .optional()
    .catch(undefined),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(LIST_PAGE_MAX)
    .optional()
    .catch(undefined),
})
