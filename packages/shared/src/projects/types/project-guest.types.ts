import type { z } from 'zod'
import type {
  addProjectGuestRequestSchema,
  projectGuestResponseSchema,
  projectGuestSchema,
  projectGuestsResponseSchema,
} from '@/projects/schemas'

export type ProjectGuest = z.infer<typeof projectGuestSchema>

export type AddProjectGuestRequest = z.infer<typeof addProjectGuestRequestSchema>

export type ProjectGuestResponse = z.infer<typeof projectGuestResponseSchema>

export type ProjectGuestsResponse = z.infer<typeof projectGuestsResponseSchema>
