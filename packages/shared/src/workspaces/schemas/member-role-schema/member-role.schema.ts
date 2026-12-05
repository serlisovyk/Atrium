import { z } from 'zod'
import { MEMBER_ROLES } from '@/workspaces/constants'

export const memberRoleSchema = z.enum(MEMBER_ROLES)
