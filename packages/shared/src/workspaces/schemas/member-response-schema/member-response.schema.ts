import { z } from 'zod'
import { memberSchema } from '../member-schema'

export const memberResponseSchema = z.object({ member: memberSchema })
