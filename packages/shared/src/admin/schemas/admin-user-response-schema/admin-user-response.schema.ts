import { z } from 'zod'
import { adminUserSchema } from '../admin-user-schema'

export const adminUserResponseSchema = z.object({ user: adminUserSchema })
