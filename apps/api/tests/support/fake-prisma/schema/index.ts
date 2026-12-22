import type { Row } from '../engine/types'
import { db } from '../store'
import { auditModels } from './audit'
import { fileModels } from './files'
import { identityModels } from './identity'
import { notificationModels } from './notifications'
import { projectModels } from './projects'
import { savedModels } from './saved'
import { taskModels } from './tasks'
import { workspaceModels } from './workspaces'

export const MODELS = {
  ...identityModels,
  ...workspaceModels,
  ...projectModels,
  ...taskModels,
  ...notificationModels,
  ...savedModels,
  ...fileModels,
  ...auditModels,
}

export type ModelName = keyof typeof MODELS

export function rowsOf(model: ModelName): Row[] {
  return db[MODELS[model].table]
}
