import { Clock, Columns3, List, ListTodo } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { PROJECT_VIEW } from '@shared/constants'
import { useProjectView } from '../../hooks'
import type { ProjectViewSwitchProps } from '../../types'

export function ProjectViewSwitch({ hasBacklog }: ProjectViewSwitchProps) {
  const { t } = useTranslation()

  const { view, changeView } = useProjectView(hasBacklog)

  const baseOptions = [
    { value: PROJECT_VIEW.BOARD, label: t('taskList.view.board'), icon: Columns3 },
    { value: PROJECT_VIEW.LIST, label: t('taskList.view.list'), icon: List },
  ]

  const backlogOption = {
    value: PROJECT_VIEW.BACKLOG,
    label: t('taskList.view.backlog'),
    icon: ListTodo,
  }

  const timeOption = {
    value: PROJECT_VIEW.TIME,
    label: t('taskList.view.time'),
    icon: Clock,
  }

  const viewOptions = hasBacklog ? [...baseOptions, backlogOption] : baseOptions

  const options = [...viewOptions, timeOption]

  return (
    <SegmentedSwitch
      label={t('taskList.view.label')}
      options={options}
      value={view}
      onChange={changeView}
    />
  )
}
