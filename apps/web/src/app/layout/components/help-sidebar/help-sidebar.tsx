import { House } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { SidebarSlot } from '@app/types'
import { HelpMatches, HelpSearch, useHelpResults } from '@features/help'
import { ROUTES } from '@shared/config'
import { useIsSidebarCollapsed } from '../../hooks'
import { SidebarLink } from '../sidebar-link'
import { SidebarShell } from '../sidebar-shell'
import styles from './help-sidebar.module.css'

export function HelpSidebar({ id, ref, onToggle }: SidebarSlot) {
  const { t } = useTranslation()

  const isCollapsed = useIsSidebarCollapsed()

  const { query, results } = useHelpResults()

  return (
    <SidebarShell id={id} ref={ref} onToggle={onToggle}>
      {!isCollapsed && (
        <li className={styles.search}>
          <HelpSearch />
        </li>
      )}
      <SidebarLink
        to={ROUTES.HELP}
        labelKey="help.nav.home"
        icon={House}
        isCollapsed={isCollapsed}
        isExact
        isKeepingSearch
      />
      {results.map(({ section, headings }) => (
        <SidebarLink
          key={section.id}
          to={ROUTES.HELP_SECTION}
          section={section.id}
          labelKey={section.titleKey}
          icon={section.icon}
          query={query}
          isCollapsed={isCollapsed}
          isKeepingSearch
          action={!isCollapsed && <HelpMatches headings={headings} query={query} />}
        />
      ))}
      {results.length === 0 && !isCollapsed && (
        <li className={styles.empty}>{t('help.search.empty')}</li>
      )}
    </SidebarShell>
  )
}
