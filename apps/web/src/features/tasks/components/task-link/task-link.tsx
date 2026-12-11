import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import type { TaskLinkProps } from '../../types'

export function TaskLink(props: TaskLinkProps) {
  const {
    projectKey,
    number,
    isReplace = false,
    className,
    children,
    ...anchorProps
  } = props

  const { slug } = useWorkspace()

  return (
    <Link
      to={ROUTES.TASK}
      params={{ slug, key: projectKey, number: String(number) }}
      search={(previous) => previous}
      replace={isReplace}
      className={className}
      {...anchorProps}
    >
      {children}
    </Link>
  )
}
