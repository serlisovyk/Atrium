import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import {
  INVITE_DEFAULT_EXPIRY_DAYS,
  INVITE_EXPIRY_DAYS,
  INVITE_SINGLE_USE,
} from '@/invites/constants'
import { pageMetaSchema } from '@/pagination/schemas'
import { slugSchema } from '@/slugs/schemas'
import { memberRoleSchema } from '@/workspaces/schemas'
import { INVITE_TOKEN_MAX_LENGTH } from '../constants'

export const inviteSchema = z.object({
  id: z.uuid(),
  role: memberRoleSchema,
  expiresAt: z.iso.datetime(),
  maxUses: z.number().int().positive().nullable(),
  usedCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  createdBy: z.object({
    id: z.uuid(),
    name: z.string(),
    avatarUrl: userSchema.shape.avatarUrl,
  }),
})

export const inviteParamsSchema = z.object({ id: z.uuid() })

export const inviteTokenParamsSchema = z.object({
  token: z.string().min(1).max(INVITE_TOKEN_MAX_LENGTH),
})

export const invitePreviewResponseSchema = z.object({
  workspaceName: z.string(),
  role: memberRoleSchema,
  workspaceSlug: slugSchema.optional(),
})

export const createInviteRequestSchema = z.object({
  role: memberRoleSchema,
  expiresInDays: z.literal(INVITE_EXPIRY_DAYS).default(INVITE_DEFAULT_EXPIRY_DAYS),
  maxUses: z.literal(INVITE_SINGLE_USE).nullable().default(INVITE_SINGLE_USE),
})

export const createInviteResponseSchema = z.object({
  invite: inviteSchema,
  token: z.string().min(1),
})

export const invitesResponseSchema = pageMetaSchema.extend({
  invites: z.array(inviteSchema),
})

export const acceptInviteResponseSchema = z.object({ workspaceSlug: slugSchema })
