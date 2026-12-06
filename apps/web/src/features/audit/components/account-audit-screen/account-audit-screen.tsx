import { useAccountAuditPage } from '../../hooks'
import { useAccountAuditQuery } from '../../queries'
import { AuditLog } from '../audit-log'

export function AccountAuditScreen() {
  const { page, changePage } = useAccountAuditPage()

  const { events, pageCount, isPending, isError, refetch } =
    useAccountAuditQuery(page)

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
