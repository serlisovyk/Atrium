import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { ShortcutKeys } from '@features/shortcuts'
import type { SearchCommandRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchCommandRow({ command }: SearchCommandRowProps) {
  const { id, icon: Icon, shortcutId } = command

  const { t } = useTranslation()

  return (
    <SearchRow
      icon={<Icon strokeWidth={ICON_STROKE_WIDTH} />}
      title={t(`commands.${id}.title`)}
      hotkey={shortcutId && <ShortcutKeys id={shortcutId} />}
    />
  )
}
