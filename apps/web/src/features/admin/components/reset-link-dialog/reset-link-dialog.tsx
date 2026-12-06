import { useTranslation } from 'react-i18next'
import { Button, Dialog, TextField } from '@atrium/ui'
import { useCopyText } from '@shared/hooks'
import { formatDate } from '@shared/utils/format-date'
import { buildResetLink } from '../../utils'
import type { ResetLinkDialogProps } from '../../types'
import styles from './reset-link-dialog.module.css'

export function ResetLinkDialog({ link, onClose }: ResetLinkDialogProps) {
  const { t, i18n } = useTranslation()

  const { isCopied, isFailed, copy } = useCopyText()

  const url = link ? buildResetLink(link.token) : ''
  const date = link ? formatDate(link.expiresAt, i18n.language) : ''

  return (
    <Dialog
      title={t('admin.users.resetLink.title')}
      closeLabel={t('shell.close')}
      isOpen={link !== undefined}
      onClose={onClose}
    >
      <div className={styles.link}>
        <TextField
          label={t('admin.users.resetLink.label')}
          hint={t('admin.users.resetLink.hint', { date })}
          value={url}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
        {isCopied && <p role="status">{t('admin.users.resetLink.copied')}</p>}
        {isFailed && <p role="alert">{t('admin.users.resetLink.copyError')}</p>}
        <div className={styles.buttons}>
          <Button variant="secondary" onClick={onClose}>
            {t('admin.users.resetLink.done')}
          </Button>
          <Button variant="primary" onClick={() => void copy(url)}>
            {t('admin.users.resetLink.copy')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
