import { Columns3, List } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { PROJECT_VIEW } from '../../constants'
import { useProjectView } from '../../hooks'

export function ProjectViewSwitch() {
  const { t } = useTranslation()

  const { view, changeView } = useProjectView()

  const options = [
    { value: PROJECT_VIEW.BOARD, label: t('taskList.view.board'), icon: Columns3 },
    { value: PROJECT_VIEW.LIST, label: t('taskList.view.list'), icon: List },
  ]

  return (
    <SegmentedSwitch
      label={t('taskList.view.label')}
      options={options}
      value={view}
      onChange={changeView}
    />
  )
}
