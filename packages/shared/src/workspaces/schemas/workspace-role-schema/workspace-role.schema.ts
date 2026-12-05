import { z } from 'zod'
import { WORKSPACE_ROLE } from '@/workspaces/constants'

export const workspaceRoleSchema = z.enum(WORKSPACE_ROLE)
