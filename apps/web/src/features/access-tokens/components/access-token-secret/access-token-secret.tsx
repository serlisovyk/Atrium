import { useTranslation } from 'react-i18next'
import { Button, TextField } from '@atrium/ui'
import { useCopyText } from '@shared/hooks'
import type { AccessTokenSecretProps } from '../../types'
import styles from './access-token-secret.module.css'

export function AccessTokenSecret({ token, onDone }: AccessTokenSecretProps) {
  const { t } = useTranslation()

  const { isCopied, isFailed, copy } = useCopyText()

  return (
    <div className={styles.secret}>
      <TextField
        label={t('accessTokens.secret.label')}
        hint={t('accessTokens.secret.warning')}
        value={token}
        readOnly
        autoComplete="off"
        onFocus={(event) => event.currentTarget.select()}
      />
      {isCopied && <p role="status">{t('accessTokens.secret.copied')}</p>}
      {isFailed && <p role="alert">{t('accessTokens.secret.copyError')}</p>}
      <div className={styles.buttons}>
        <Button variant="secondary" onClick={onDone}>
          {t('accessTokens.secret.done')}
        </Button>
        <Button variant="primary" onClick={() => void copy(token)}>
          {t('accessTokens.secret.copy')}
        </Button>
      </div>
    </div>
  )
}
