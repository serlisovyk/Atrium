import { useWorkspace } from '@features/workspaces'
import { useWorkspaceAuditPage } from '../../hooks'
import { useWorkspaceAuditQuery } from '../../queries'
import { AuditLog } from '../audit-log'

export function WorkspaceAuditScreen() {
  const { slug } = useWorkspace()

  const { page, changePage } = useWorkspaceAuditPage()

  const { events, pageCount, isPending, isError, refetch } = useWorkspaceAuditQuery(
    slug,
    page,
  )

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
