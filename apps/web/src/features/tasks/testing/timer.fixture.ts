import type { Task, Timer } from '@atrium/shared'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MILLISECONDS_PER_MINUTE = 60_000

export function createTimer(task: Task, minutesAgo = 25): Timer {
  return {
    id: 'e0000000-0000-4000-8000-000000000001',
    startedAt: new Date(
      Date.now() - minutesAgo * MILLISECONDS_PER_MINUTE,
    ).toISOString(),
    date: '2026-12-12',
    task: {
      id: task.id,
      number: task.number,
      title: task.title,
      projectId: PROJECT.id,
      projectKey: PROJECT.key,
      workspaceSlug: WORKSPACE.slug,
    },
  }
}
