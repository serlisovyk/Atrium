import type { z } from 'zod'
import type { adminUsersQuerySchema } from '@/admin/schemas'

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>
