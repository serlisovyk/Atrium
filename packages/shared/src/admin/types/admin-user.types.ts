import type { z } from 'zod'
import type {
  adminUserResponseSchema,
  adminUserSchema,
  adminUsersQuerySchema,
  adminUsersResponseSchema,
  banUserRequestSchema,
} from '@/admin/schemas'

export type AdminUser = z.infer<typeof adminUserSchema>

export type AdminUserResponse = z.infer<typeof adminUserResponseSchema>

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>

export type AdminUsersResponse = z.infer<typeof adminUsersResponseSchema>

export type BanUserRequest = z.infer<typeof banUserRequestSchema>
