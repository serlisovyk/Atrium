import { z } from 'zod'
import {
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
} from '@/workspaces/constants'

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(WORKSPACE_NAME_MIN_LENGTH)
  .max(WORKSPACE_NAME_MAX_LENGTH)
