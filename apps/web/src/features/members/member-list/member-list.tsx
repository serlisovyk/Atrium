import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useMembers } from '../hooks'
import { MemberItem } from '../member-item'
import styles from './member-list.module.css'

export function MemberList() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { data, isPending, isError, refetch } = useMembers(slug)

  return (
    <>
      {isPending && <Spinner label={t('members.loading')} />}
      {data && (
        <ul className={styles.list}>
          {data.members.map((member) => (
            <MemberItem key={member.userId} member={member} />
          ))}
        </ul>
      )}
      {isError && !data && (
        <div className={styles.error}>
          <p role="alert">{t('members.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('members.retry')}
          </Button>
        </div>
      )}
    </>
  )
}
