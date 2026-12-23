import { vi } from 'vitest'
import { createModel } from './engine/model'
import { executeRaw, queryRaw } from './raw'
import { db } from './store'
import { runTransaction } from './transaction'

export { db }

const models = {
  user: createModel('user'),
  refreshToken: createModel('refreshToken'),
  passwordResetLink: createModel('passwordResetLink'),
  accessToken: createModel('accessToken'),
  oauthAccount: createModel('oauthAccount'),
  workspace: createModel('workspace'),
  membership: createModel('membership'),
  invite: createModel('invite'),
  project: createModel('project'),
  projectGuest: createModel('projectGuest'),
  status: createModel('status'),
  label: createModel('label'),
  sprint: createModel('sprint'),
  task: createModel('task'),
  taskEvent: createModel('taskEvent'),
  taskComment: createModel('taskComment'),
  timeEntry: createModel('timeEntry'),
  taskTimer: createModel('taskTimer'),
  taskLabel: createModel('taskLabel'),
  taskLink: createModel('taskLink'),
  taskTemplate: createModel('taskTemplate'),
  taskTemplateLabel: createModel('taskTemplateLabel'),
  taskAttachment: createModel('taskAttachment'),
  taskWatcher: createModel('taskWatcher'),
  notification: createModel('notification'),
  savedItem: createModel('savedItem'),
  file: createModel('file'),
  auditEvent: createModel('auditEvent'),
}

const client = { ...models, $queryRaw: queryRaw, $executeRaw: executeRaw }

export const fakePrisma = { ...client, db: client, runTransaction }

export function resetFakePrisma() {
  for (const rows of Object.values(db)) rows.length = 0

  runTransaction.mockClear()
  queryRaw.mockReset()
  executeRaw.mockClear()

  for (const model of Object.values(models)) {
    for (const method of Object.values(model)) {
      if (vi.isMockFunction(method)) method.mockClear()
    }
  }
}
