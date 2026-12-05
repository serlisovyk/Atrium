import type { z } from 'zod'
import type { banUserRequestSchema } from '@/admin/schemas'

export type BanUserRequest = z.infer<typeof banUserRequestSchema>
