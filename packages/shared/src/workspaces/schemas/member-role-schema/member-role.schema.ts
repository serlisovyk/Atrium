import { z } from 'zod'
import { WORKSPACE_ROLE } from '@/workspaces/constants'

export const memberRoleSchema = z.enum([
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
  WORKSPACE_ROLE.GUEST,
])
