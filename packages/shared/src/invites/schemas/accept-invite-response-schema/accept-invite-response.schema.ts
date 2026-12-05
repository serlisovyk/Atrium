import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'

export const acceptInviteResponseSchema = z.object({ workspaceSlug: slugSchema })
