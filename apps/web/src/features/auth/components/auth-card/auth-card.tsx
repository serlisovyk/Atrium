import { Link } from '@tanstack/react-router'
import { APP_NAME } from '@shared/constants'
import type { AuthCardProps } from '../../types'
import styles from './auth-card.module.css'

export function AuthCard(props: AuthCardProps) {
  const { title, footerText, footerLinkLabel, footerLinkTo, children } = props

  return (
    <div className={styles.card}>
      <p className={styles.brand}>{APP_NAME}</p>
      <h1 className={styles.title}>{title}</h1>
      {children}
      <p className={styles.footer}>
        {footerText}{' '}
        <Link to={footerLinkTo} className={styles.link}>
          {footerLinkLabel}
        </Link>
      </p>
    </div>
  )
}
