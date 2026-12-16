import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { useOpenSearch } from '@features/search'
import { SIDEBAR_CLOSING_ATTRIBUTE } from '../../constants'
import { useIsDesktop } from '../../hooks'
import linkStyles from '../sidebar-link/sidebar-link.module.css'
import styles from './sidebar-search-item.module.css'

const CLOSING_PROPS = { [SIDEBAR_CLOSING_ATTRIBUTE]: true }

export function SidebarSearchItem() {
  const { t } = useTranslation()

  const isDesktop = useIsDesktop()
  const openSearch = useOpenSearch()

  if (isDesktop) return null

  return (
    <li>
      <button
        type="button"
        className={`${linkStyles.item} ${styles.button}`}
        onClick={openSearch}
        {...CLOSING_PROPS}
      >
        <Search
          className={linkStyles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span>{t('search.open')}</span>
      </button>
    </li>
  )
}
