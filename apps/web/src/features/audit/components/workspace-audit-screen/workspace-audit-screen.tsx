import { useWorkspace } from '@features/workspaces'
import { useLastPageRedirect } from '@shared/hooks'
import { WORKSPACE_AUDIT_GROUPS } from '../../constants'
import { useAuditPage, useWorkspaceAuditSearch } from '../../hooks'
import { useWorkspaceAuditQuery } from '../../queries'
import { toAuditRequest } from '../../utils'
import { AuditLog } from '../audit-log'

export function WorkspaceAuditScreen() {
  const { slug } = useWorkspace()

  const { search, change } = useWorkspaceAuditSearch()

  const { page, changePage, replacePage } = useAuditPage(search, change)

  const request = toAuditRequest(search, WORKSPACE_AUDIT_GROUPS, search.actorId)

  const { events, pageCount, isPending, isError, isSettled, refetch } =
    useWorkspaceAuditQuery(slug, request)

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
