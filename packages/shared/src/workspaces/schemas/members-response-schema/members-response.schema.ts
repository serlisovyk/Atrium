import { z } from 'zod'
import { memberSchema } from '../member-schema'

export const membersResponseSchema = z.object({ members: z.array(memberSchema) })
