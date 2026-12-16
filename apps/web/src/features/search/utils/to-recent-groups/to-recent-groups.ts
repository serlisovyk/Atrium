import type { RecentTask } from '@shared/recent-tasks'
import type { SearchGroup, SearchRecentItem } from '../../types'

export function toRecentGroups(
  slug: string,
  recentTasks: readonly RecentTask[],
): SearchGroup[] {
  const items = recentTasks
    .filter(({ workspaceSlug }) => workspaceSlug === slug)
    .map((task): SearchRecentItem => {
      return { kind: 'recent', id: `recent-${task.projectKey}-${task.number}`, task }
    })

  if (items.length === 0) return []

  return [{ id: 'recent', labelKey: 'search.groups.recent', items }]
}
