import { z } from 'zod'
import { adminUserSchema } from '../admin-user-schema'

export const adminUsersResponseSchema = z.object({
  users: z.array(adminUserSchema),
  total: z.number().int().min(0),
  page: z.number().int(),
  pageSize: z.number().int(),
})
