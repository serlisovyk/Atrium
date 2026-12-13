import { useLastPageRedirect } from '@shared/hooks'
import { ACCOUNT_AUDIT_GROUPS } from '../../constants'
import { useAccountAuditSearch, useAuditPage } from '../../hooks'
import { useAccountAuditQuery } from '../../queries'
import { toAuditRequest } from '../../utils'
import { AuditLog } from '../audit-log'

export function AccountAuditScreen() {
  const { search, change } = useAccountAuditSearch()

  const { page, changePage, replacePage } = useAuditPage(search, change)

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
      onPageChange={changePage}
      onRetry={() => void refetch()}
    />
  )
}
