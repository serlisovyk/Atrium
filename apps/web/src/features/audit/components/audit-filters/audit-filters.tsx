import { useTranslation } from 'react-i18next'
import { DateField, MultiSelectField, SelectField } from '@atrium/ui'
import { useDateFieldLabels } from '@shared/forms'
import { ListFilters } from '@shared/filters'
import type { AuditFiltersProps } from '../../types'

export function AuditFilters({ filters }: AuditFiltersProps) {
  const {
    text,
    chips,
    groupLabel,
    groupOptions,
    groupValue,
    actorLabel,
    actorOptions,
    actorValue,
    from,
    to,
    setText,
    changeGroups,
    changeActor,
    changeDay,
    reset,
  } = filters

  const { t } = useTranslation()

  const { locale, labels, placeholder } = useDateFieldLabels()

  return (
    <ListFilters text={text} chips={chips} onTextChange={setText} onReset={reset}>
      <MultiSelectField
        label={groupLabel}
        options={groupOptions}
        value={groupValue}
        emptyText={t('common.filters.empty')}
        removeText={(name) => t('common.filters.remove', { name })}
        onChange={changeGroups}
      />
      {actorOptions && (
        <SelectField
          label={actorLabel}
          options={actorOptions}
          value={actorValue}
          onChange={(event) => changeActor(event.target.value)}
        />
      )}
      <DateField
        label={t('audit.filters.from')}
        value={from}
        locale={locale}
        labels={labels}
        placeholder={placeholder}
        onChange={(value) => changeDay('from', value)}
      />
      <DateField
        label={t('audit.filters.to')}
        value={to}
        locale={locale}
        labels={labels}
        placeholder={placeholder}
        onChange={(value) => changeDay('to', value)}
      />
    </ListFilters>
  )
}
