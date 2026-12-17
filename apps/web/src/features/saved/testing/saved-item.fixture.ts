import type { SavedProjectItem, SavedTaskItem } from '@atrium/shared'
import { PROJECT } from '@features/projects/testing'
import { FOOTER_TASK } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const SAVED_WORKSPACE = {
  id: WORKSPACE.id,
  slug: WORKSPACE.slug,
  name: WORKSPACE.name,
}

const SAVED_PROJECT = { id: PROJECT.id, key: PROJECT.key, name: PROJECT.name }

export const SAVED_TASK_ITEM: SavedTaskItem = {
  id: '0195d6c0-0000-7000-8000-000000000001',
  kind: 'task',
  createdAt: '2026-12-16T10:00:00.000Z',
  task: {
    id: FOOTER_TASK.id,
    number: FOOTER_TASK.number,
    key: FOOTER_TASK.key,
    title: FOOTER_TASK.title,
    project: SAVED_PROJECT,
  },
  workspace: SAVED_WORKSPACE,
}

export const SAVED_PROJECT_ITEM: SavedProjectItem = {
  id: '0195d6c0-0000-7000-8000-000000000002',
  kind: 'project',
  createdAt: '2026-12-16T09:00:00.000Z',
  project: SAVED_PROJECT,
  workspace: SAVED_WORKSPACE,
}
