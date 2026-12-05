import type { z } from 'zod'
import type { adminUserResponseSchema } from '@/admin/schemas'

export type AdminUserResponse = z.infer<typeof adminUserResponseSchema>
