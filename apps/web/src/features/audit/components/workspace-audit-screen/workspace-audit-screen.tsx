import { useWorkspace } from '@features/workspaces'
import { useLastPageRedirect } from '@shared/hooks'
import { useWorkspaceAuditPage } from '../../hooks'
import { useWorkspaceAuditQuery } from '../../queries'
import { AuditLog } from '../audit-log'

export function WorkspaceAuditScreen() {
  const { slug } = useWorkspace()

  const { page, changePage, replacePage } = useWorkspaceAuditPage()

  const { events, pageCount, isPending, isError, isSettled, refetch } =
    useWorkspaceAuditQuery(slug, page)

  useLastPageRedirect({ page, pageCount, isSettled, replacePage })

  return (
    <AuditLog
      events={events}
      page={page}
      pageCount={pageCount}
      isPending={isPending}
      isError={isError}
      onPageChange={changePage}
      onRetry={() => void refetch()}
    />
  )
}
