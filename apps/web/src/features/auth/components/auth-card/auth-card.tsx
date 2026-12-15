import { Link, useSearch } from '@tanstack/react-router'
import { Logo } from '@shared/components/logo'
import { PrivacyLink } from '@shared/components/privacy-link'
import type { AuthCardProps } from '../../types'
import styles from './auth-card.module.css'

export function AuthCard(props: AuthCardProps) {
  const { title, footerText, footerLinkLabel, footerLinkTo, children } = props

  const { redirect } = useSearch({ strict: false })

  return (
    <div className={styles.card}>
      <Logo />
      <h1 className={styles.title}>{title}</h1>
      {children}
      {footerLinkTo && (
        <div className={styles.footer}>
          <p>
            {footerText}{' '}
            <Link to={footerLinkTo} search={{ redirect }}>
              {footerLinkLabel}
            </Link>
          </p>
          <p>
            <PrivacyLink />
          </p>
        </div>
      )}
    </div>
  )
}
