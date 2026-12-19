import { joinFilterValue, splitFilterValue } from '@shared/filters'
import { AUDIT_GROUP_TYPES } from '../../constants'
import type { AuditGroup, AuditListRequest, AuditSearch } from '../../types'

export function toAuditRequest(
  search: AuditSearch,
  groups: readonly AuditGroup[],
  actorId?: string,
): AuditListRequest {
  const { searchTerm, from, to, page = 1 } = search

  const types = splitFilterValue(search.group).flatMap((id) => {
    const group = groups.find((candidate) => candidate === id)

    if (!group) return []

    return AUDIT_GROUP_TYPES[group]
  })

  return { page, searchTerm, type: joinFilterValue(types), actorId, from, to }
}
