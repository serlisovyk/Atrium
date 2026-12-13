import { useLastPageRedirect } from '@shared/hooks'
import { ACCOUNT_AUDIT_GROUPS } from '../../constants'
import { useAccountAuditSearch, useAuditFilters, useAuditPage } from '../../hooks'
import { useAccountAuditQuery } from '../../queries'
import { hasAuditFilters, toAuditRequest } from '../../utils'
import { AuditFilters } from '../audit-filters'
import { AuditLog } from '../audit-log'

export function AccountAuditScreen() {
  const { search, change } = useAccountAuditSearch()

  const { page, changePage, replacePage } = useAuditPage(search, change)

  const filters = useAuditFilters({
    search,
    groups: ACCOUNT_AUDIT_GROUPS,
    onChange: change,
  })

  const request = toAuditRequest(search, ACCOUNT_AUDIT_GROUPS)

  const { events, pageCount, isPending, isError, isSettled, refetch } =
    useAccountAuditQuery(request)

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
