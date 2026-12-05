import type { z } from 'zod'
import type { adminUserSchema } from '@/admin/schemas'

export type AdminUser = z.infer<typeof adminUserSchema>
