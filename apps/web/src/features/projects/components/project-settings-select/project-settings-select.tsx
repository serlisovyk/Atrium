import { useNavigate } from '@tanstack/react-router'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { SelectField } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useProjectSettingsMenu } from '../../hooks'

export function ProjectSettingsSelect() {
  const { t } = useTranslation()

  const navigate = useNavigate()

  const { slug, key, sections, currentId } = useProjectSettingsMenu()

  const options = sections.map(({ id, labelKey }) => ({
    value: id,
    label: t(labelKey),
  }))

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    void navigate({
      to: ROUTES.PROJECT_SETTINGS,
      params: { slug, key, section: event.target.value },
    })
  }

  return (
    <SelectField
      label={t('projects.settings.sectionSelect')}
      options={options}
      value={currentId}
      onChange={handleChange}
    />
  )
}
