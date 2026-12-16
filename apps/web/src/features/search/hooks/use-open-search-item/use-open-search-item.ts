import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { toCommentAnchor } from '@features/tasks'
import type { SearchItem } from '../../types'

export function useOpenSearchItem(slug: string) {
  const navigate = useNavigate()

  const openTask = (key: string, number: number, hash?: string) => {
    void navigate({
      to: ROUTES.TASK,
      params: { slug, key, number: String(number) },
      hash,
    })
  }

  return (item: SearchItem) => {
    switch (item.kind) {
      case 'project':
        void navigate({
          to: ROUTES.PROJECT,
          params: { slug, key: item.project.key },
        })
        break
      case 'task':
        openTask(item.task.project.key, item.task.number)
        break
      case 'comment': {
        const { id, project, task } = item.comment

        openTask(project.key, task.number, toCommentAnchor(id))
        break
      }
      case 'recent':
        openTask(item.task.projectKey, item.task.number)
        break
    }
  }
}
