import type { z } from 'zod'
import type { userSchema } from '@/users/schemas'

export type User = z.infer<typeof userSchema>
