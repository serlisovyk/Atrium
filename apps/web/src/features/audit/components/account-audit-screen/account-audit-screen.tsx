import { useLastPageRedirect } from '@shared/hooks'
import { useAccountAuditPage } from '../../hooks'
import { useAccountAuditQuery } from '../../queries'
import { AuditLog } from '../audit-log'

export function AccountAuditScreen() {
  const { page, changePage, replacePage } = useAccountAuditPage()

  const { events, pageCount, isPending, isError, isSettled, refetch } =
    useAccountAuditQuery(page)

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
