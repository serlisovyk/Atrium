import { z } from 'zod'
import { memberRoleSchema } from '../member-role-schema'

export const updateMemberRequestSchema = z.object({ role: memberRoleSchema })
