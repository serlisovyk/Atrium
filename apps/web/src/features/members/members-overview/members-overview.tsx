import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { MemberList } from '../member-list'
import styles from './members-overview.module.css'

export function MembersOverview() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('members.title')}
      </h2>
      <MemberList />
    </section>
  )
}
