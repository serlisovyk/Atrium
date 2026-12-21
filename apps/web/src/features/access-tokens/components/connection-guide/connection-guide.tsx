import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { buildMcpConfig, buildMcpUrl } from '../../utils'
import styles from './connection-guide.module.css'

export function ConnectionGuide() {
  const { t } = useTranslation()

  const headingId = useId()

  const url = buildMcpUrl(window.location.origin)

  return (
    <section aria-labelledby={headingId} className={styles.guide}>
      <h2 id={headingId} className={styles.title}>
        {t('accessTokens.guide.title')}
      </h2>
      <p className={styles.hint}>{t('accessTokens.guide.description')}</p>
      <div className={styles.block}>
        <h3 className={styles.label}>{t('accessTokens.guide.address')}</h3>
        <pre className={styles.code}>
          <code>{url}</code>
        </pre>
      </div>
      <div className={styles.block}>
        <h3 className={styles.label}>{t('accessTokens.guide.config')}</h3>
        <pre className={styles.code}>
          <code>{buildMcpConfig(url)}</code>
        </pre>
      </div>
    </section>
  )
}
