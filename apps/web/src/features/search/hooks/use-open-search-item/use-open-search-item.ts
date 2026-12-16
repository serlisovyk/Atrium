import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import type { SearchItem } from '../../types'

export function useOpenSearchItem(slug: string) {
  const navigate = useNavigate()

  return (item: SearchItem) => {
    if (item.kind === 'project') {
      void navigate({ to: ROUTES.PROJECT, params: { slug, key: item.project.key } })

      return
    }

    const { number } = item.task
    const key = item.kind === 'task' ? item.task.project.key : item.task.projectKey

    void navigate({
      to: ROUTES.TASK,
      params: { slug, key, number: String(number) },
    })
  }
}
