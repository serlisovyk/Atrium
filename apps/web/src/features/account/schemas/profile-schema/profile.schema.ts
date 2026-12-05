import { nameSchema } from '@atrium/shared'
import { z } from 'zod'

export const profileSchema = z.object({ name: nameSchema })
