import { getRouteApi } from '@tanstack/react-router'
import type { AuditSearchOptions, WorkspaceAuditSearch } from '../../types'
import { toAuditNavigation } from '../../utils'

const logRoute = getRouteApi('/_shell/workspaces/$slug/log')

export function useWorkspaceAuditSearch() {
  const search = logRoute.useSearch()

  const navigate = logRoute.useNavigate()

  const change = (
    changes: WorkspaceAuditSearch,
    options: AuditSearchOptions = {},
  ) => {
    void navigate(toAuditNavigation<WorkspaceAuditSearch>(changes, options))
  }

  return { search, change }
}
