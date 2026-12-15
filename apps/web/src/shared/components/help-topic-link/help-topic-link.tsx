import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import type { HelpTopicLinkProps } from '../types'
import styles from './help-topic-link.module.css'

export function HelpTopicLink({ section, children, onClick }: HelpTopicLinkProps) {
  return (
    <Link
      to={ROUTES.HELP_SECTION}
      params={{ section }}
      className={styles.link}
      onClick={onClick}
    >
      {children}
    </Link>
  )
}
