import type { MultiSelectOption, SelectFieldOption } from '@atrium/ui'
import type { FilterChip } from '@shared/filters'
import type { AuditDayField } from './audit-day-field.types'
import type { AuditGroup } from './audit-group.types'
import type { AuditSearchChange } from './audit-search-change.types'
import type { WorkspaceAuditSearch } from './audit-search.types'

export interface UseAuditFiltersProps {
  search: WorkspaceAuditSearch
  groups: readonly AuditGroup[]
  actors?: readonly SelectFieldOption[]
  onChange: AuditSearchChange
}

export interface AuditFiltersState {
  text: string
  chips: readonly FilterChip[]
  groupLabel: string
  groupOptions: readonly MultiSelectOption[]
  groupValue: string[]
  actorLabel: string
  actorOptions?: readonly SelectFieldOption[]
  actorValue: string
  from: string
  to: string
  setText: (text: string) => void
  changeGroups: (values: string[]) => void
  changeActor: (value: string) => void
  changeDay: (field: AuditDayField, value: string) => void
  reset: () => void
}

export interface AuditFiltersProps {
  filters: AuditFiltersState
}
