import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import { projectParamsSchema } from './project.schemas'

export const projectGuestSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  email: z.email(),
  avatarUrl: userSchema.shape.avatarUrl,
  addedAt: z.iso.datetime(),
})

export const projectGuestParamsSchema = projectParamsSchema.extend({
  userId: z.uuid(),
})

export const addProjectGuestRequestSchema = z.object({ userId: z.uuid() })

export const projectGuestResponseSchema = z.object({ guest: projectGuestSchema })

export const projectGuestsResponseSchema = z.object({
  guests: z.array(projectGuestSchema),
})
