import { z } from 'zod'

export const transferWorkspaceRequestSchema = z.object({ userId: z.uuid() })
