import { useTranslation } from 'react-i18next'
import {
  formatFilterValues,
  joinFilterValue,
  splitFilterValue,
  useSearchText,
  type FilterChip,
} from '@shared/filters'
import { CLEARED_AUDIT_FILTERS } from '../../constants'
import type {
  AuditDayField,
  AuditFiltersState,
  UseAuditFiltersProps,
} from '../../types'
import { toDaysChange } from '../../utils'
import { useAuditPeriodText } from '../use-audit-period-text'

export function useAuditFilters(props: UseAuditFiltersProps): AuditFiltersState {
  const { search, groups, actors, onChange } = props

  const { t } = useTranslation()

  const { text, setText } = useSearchText(search.searchTerm, (value) => {
    onChange({ searchTerm: value, page: undefined }, { isReplace: true })
  })

  const periodText = useAuditPeriodText(search)

  const groupLabel = t('audit.filters.group')

  const actorLabel = t('audit.filters.actor')

  const groupOptions = groups.map((group) => ({
    value: group,
    text: t(`audit.groups.${group}`),
  }))

  const actorOptions = actors && [
    { value: '', label: t('audit.filters.anyActor') },
    ...actors,
  ]

  const groupValue = splitFilterValue(search.group)

  const actorValue = search.actorId ?? ''

  const changeGroups = (values: string[]) => {
    onChange({ group: joinFilterValue(values), page: undefined })
  }

  const changeActor = (value: string) => {
    onChange({ actorId: value || undefined, page: undefined })
  }

  const changeDay = (field: AuditDayField, value: string) => {
    onChange({ ...toDaysChange(search, field, value), page: undefined })
  }

  const reset = () => {
    setText('')
    onChange(CLEARED_AUDIT_FILTERS)
  }

  const groupTexts = groupValue.flatMap((id) => {
    return groupOptions.find((option) => option.value === id)?.text ?? []
  })

  const actorTexts = (actors ?? []).flatMap(({ value, label }) => {
    return value === search.actorId ? label : []
  })

  const candidates = [
    {
      id: 'group',
      label: groupLabel,
      texts: groupTexts,
      onRemove: () => changeGroups([]),
    },
    {
      id: 'actor',
      label: actorLabel,
      texts: actorTexts,
      onRemove: () => changeActor(''),
    },
    {
      id: 'period',
      label: t('audit.filters.period'),
      texts: periodText ? [periodText] : [],
      onRemove: () => onChange({ from: undefined, to: undefined, page: undefined }),
    },
  ]

  const chips = candidates.flatMap(({ id, label, texts, onRemove }) => {
    if (texts.length === 0) return []

    const chip: FilterChip = { id, label, text: formatFilterValues(texts), onRemove }

    return [chip]
  })

  return {
    text,
    chips,
    groupLabel,
    groupOptions,
    groupValue,
    actorLabel,
    actorOptions,
    actorValue,
    from: search.from ?? '',
    to: search.to ?? '',
    setText,
    changeGroups,
    changeActor,
    changeDay,
    reset,
  }
}
