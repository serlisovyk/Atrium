import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { ACCESS_TOKEN_SCOPE_LABEL_KEYS } from '../../constants'
import type { AccessTokenScopesProps } from '../../types'
import styles from './access-token-scopes.module.css'

export function AccessTokenScopes({ scopes }: AccessTokenScopesProps) {
  const { t } = useTranslation()

  return (
    <div className={styles.scopes}>
      {scopes.map((scope) => (
        <Badge key={scope}>{t(ACCESS_TOKEN_SCOPE_LABEL_KEYS[scope])}</Badge>
      ))}
    </div>
  )
}
