import { z } from 'zod'
import { workspaceNameSchema } from '../workspace-name-schema'

export const deleteWorkspaceRequestSchema = z.object({ name: workspaceNameSchema })
