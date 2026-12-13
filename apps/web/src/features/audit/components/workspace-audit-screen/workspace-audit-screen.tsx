import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import { useLastPageRedirect } from '@shared/hooks'
import { WORKSPACE_AUDIT_GROUPS } from '../../constants'
import { useAuditFilters, useAuditPage, useWorkspaceAuditSearch } from '../../hooks'
import { useWorkspaceAuditQuery } from '../../queries'
import { hasAuditFilters, toAuditRequest } from '../../utils'
import { AuditFilters } from '../audit-filters'
import { AuditLog } from '../audit-log'

export function WorkspaceAuditScreen() {
  const { slug } = useWorkspace()

  const { search, change } = useWorkspaceAuditSearch()

  const { members } = useMembersQuery(slug)

  const { page, changePage, replacePage } = useAuditPage(search, change)

  const actors = (members ?? []).map(({ userId, name }) => ({
    value: userId,
    label: name,
  }))

  const filters = useAuditFilters({
    search,
    groups: WORKSPACE_AUDIT_GROUPS,
    actors,
    onChange: change,
  })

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
      isFiltered={hasAuditFilters(request)}
      filters={<AuditFilters filters={filters} />}
      onPageChange={changePage}
      onRetry={() => void refetch()}
      onReset={filters.reset}
    />
  )
}
