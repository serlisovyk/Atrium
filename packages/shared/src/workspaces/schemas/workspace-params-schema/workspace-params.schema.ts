import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'

export const workspaceParamsSchema = z.object({ slug: slugSchema })
