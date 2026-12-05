import { z } from 'zod'
import { nameSchema } from '@atrium/shared'

export const profileSchema = z.object({ name: nameSchema })
