import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { usePrefetchTask } from '../../hooks'
import type { TaskLinkProps } from '../../types'

export function TaskLink(props: TaskLinkProps) {
  const {
    projectKey,
    number,
    isReplace = false,
    isPrefetchPaused = false,
    className,
    children,
    ...anchorProps
  } = props

  const { slug } = useWorkspace()

  const prefetchHandlers = usePrefetchTask(projectKey, number, isPrefetchPaused)

  return (
    <Link
      to={ROUTES.TASK}
      params={{ slug, key: projectKey, number: String(number) }}
      search
      replace={isReplace}
      className={className}
      {...anchorProps}
      {...prefetchHandlers}
    >
      {children}
    </Link>
  )
}
