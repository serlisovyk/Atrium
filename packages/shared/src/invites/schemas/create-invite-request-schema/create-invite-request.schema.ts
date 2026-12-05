import { z } from 'zod'
import { memberRoleSchema } from '@/workspaces/schemas'
import {
  INVITE_DEFAULT_EXPIRY_DAYS,
  INVITE_EXPIRY_DAYS,
  INVITE_SINGLE_USE,
} from '@/invites/constants'

export const createInviteRequestSchema = z.object({
  role: memberRoleSchema,
  expiresInDays: z.literal(INVITE_EXPIRY_DAYS).default(INVITE_DEFAULT_EXPIRY_DAYS),
  maxUses: z.literal(INVITE_SINGLE_USE).nullable().default(INVITE_SINGLE_USE),
})
