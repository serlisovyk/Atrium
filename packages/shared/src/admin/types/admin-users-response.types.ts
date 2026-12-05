import type { z } from 'zod'
import type { adminUsersResponseSchema } from '@/admin/schemas'

export type AdminUsersResponse = z.infer<typeof adminUsersResponseSchema>
