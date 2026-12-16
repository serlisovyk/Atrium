import type { SearchResponse } from '@atrium/shared'
import type { SearchGroup } from '../../types'

export function toSearchGroups({ tasks, projects, comments }: SearchResponse) {
  const groups: SearchGroup[] = [
    {
      id: 'tasks',
      labelKey: 'search.groups.tasks',
      items: tasks.map((task) => ({ kind: 'task', id: `task-${task.id}`, task })),
    },
    {
      id: 'projects',
      labelKey: 'search.groups.projects',
      items: projects.map((project) => ({
        kind: 'project',
        id: `project-${project.id}`,
        project,
      })),
    },
    {
      id: 'comments',
      labelKey: 'search.groups.comments',
      items: comments.map((comment) => ({
        kind: 'comment',
        id: `comment-${comment.id}`,
        comment,
      })),
    },
  ]

  return groups.filter(({ items }) => items.length > 0)
}
