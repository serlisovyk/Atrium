import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useOpenSearch } from '@features/search'
import { ShortcutKeys } from '@features/shortcuts'
import { useOpenWorkspace } from '@features/workspaces'
import { useIsDesktop } from '../../hooks'
import styles from './search-button.module.css'

export function SearchButton() {
  const { t } = useTranslation()

  const isDesktop = useIsDesktop()
  const workspace = useOpenWorkspace()
  const openSearch = useOpenSearch()

  if (!workspace || !isDesktop) return null

  return (
    <Button
      variant="secondary"
      aria-label={t('search.open')}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={openSearch}
    >
      <Search
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.label}>{t('search.open')}</span>
      <span className={styles.keys}>
        <ShortcutKeys id="openSearch" />
      </span>
    </Button>
  )
}
