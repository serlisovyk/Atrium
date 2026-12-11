import { useTranslation } from 'react-i18next'

export function TaskList() {
  const { t } = useTranslation()

  return <div role="region" aria-label={t('taskList.label')} />
}
