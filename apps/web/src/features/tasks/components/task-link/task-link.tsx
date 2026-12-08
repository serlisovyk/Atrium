import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import type { TaskLinkProps } from '../../types'

export function TaskLink(props: TaskLinkProps) {
  const { projectKey, number, isReplace = false, className, children } = props

  const { slug } = useWorkspace()

  return (
    <Link
      to={ROUTES.TASK}
      params={{ slug, key: projectKey, number: String(number) }}
      replace={isReplace}
      className={className}
    >
      {children}
    </Link>
  )
}
