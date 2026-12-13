import { getRouteApi } from '@tanstack/react-router'
import type { AuditSearch, AuditSearchOptions } from '../../types'
import { toAuditNavigation } from '../../utils'

const auditRoute = getRouteApi('/_account/admin/audit')

export function useAccountAuditSearch() {
  const search = auditRoute.useSearch()

  const navigate = auditRoute.useNavigate()

  const change = (changes: AuditSearch, options: AuditSearchOptions = {}) => {
    void navigate(toAuditNavigation<AuditSearch>(changes, options))
  }

  return { search, change }
}
