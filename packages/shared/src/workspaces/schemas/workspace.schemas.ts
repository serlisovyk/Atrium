import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import {
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
  WORKSPACE_ROLE,
} from '@/workspaces/constants'

export const workspaceRoleSchema = z.enum(WORKSPACE_ROLE)

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(WORKSPACE_NAME_MIN_LENGTH)
  .max(WORKSPACE_NAME_MAX_LENGTH)

export const workspaceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: slugSchema,
  role: workspaceRoleSchema,
  iconUrl: z.url().nullable(),
  createdAt: z.iso.datetime(),
})

export const workspaceParamsSchema = z.object({ slug: slugSchema })

export const workspaceResponseSchema = z.object({
  workspace: workspaceSchema,
})

export const workspacesResponseSchema = z.object({
  workspaces: z.array(workspaceSchema),
  lastWorkspaceSlug: slugSchema.nullable(),
})

export const createWorkspaceRequestSchema = z.object({
  name: workspaceNameSchema,
  slug: slugSchema.optional(),
})

export const updateWorkspaceRequestSchema = z
  .object({
    name: workspaceNameSchema.optional(),
    slug: slugSchema.optional(),
  })
  .refine(({ name, slug }) => name !== undefined || slug !== undefined)

export const deleteWorkspaceRequestSchema = z.object({ name: workspaceNameSchema })

export const transferWorkspaceRequestSchema = z.object({ userId: z.uuid() })
