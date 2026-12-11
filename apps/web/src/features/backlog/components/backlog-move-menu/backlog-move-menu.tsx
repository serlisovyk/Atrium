import { ArrowRightLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Menu, MenuItemRadio } from '@atrium/ui'
import { BACKLOG_GROUP_KEY } from '../../constants'
import type { BacklogMoveMenuProps } from '../../types'

export function BacklogMoveMenu({ task, groups, onMove }: BacklogMoveMenuProps) {
  const { t } = useTranslation()

  const label = t('backlog.move', { key: task.key })

  const ordered = [
    ...groups.filter(({ sprint }) => sprint === null),
    ...groups.filter(({ sprint }) => sprint !== null),
  ]

  return (
    <Menu
      label={label}
      trigger={<ArrowRightLeft strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />}
    >
      {ordered.map(({ sprint }) => (
        <MenuItemRadio
          key={sprint?.id ?? BACKLOG_GROUP_KEY}
          isChecked={task.sprintId === (sprint?.id ?? null)}
          onSelect={() => onMove(task, sprint?.id ?? null)}
        >
          {sprint?.name ?? t('tasks.options.backlog')}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
