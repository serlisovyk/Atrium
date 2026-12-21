import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { formatDate } from '@shared/utils/format-date'
import { formatDateTime } from '@shared/utils/format-date-time'
import { ACCESS_TOKEN_STATUS } from '../../constants'
import { getAccessTokenStatus } from '../../utils'
import type { AccessTokenRowProps } from '../../types'
import { AccessTokenScopes } from '../access-token-scopes'
import { RevokeAccessTokenControl } from '../revoke-access-token-control'
import styles from './access-token-row.module.css'

export function AccessTokenRow({ token }: AccessTokenRowProps) {
  const { t, i18n } = useTranslation()

  const { name, prefix, scopes, expiresAt, lastUsedAt } = token

  const status = getAccessTokenStatus(token, new Date())

  const isRevoked = status === ACCESS_TOKEN_STATUS.REVOKED
  const isExpired = status === ACCESS_TOKEN_STATUS.EXPIRED

  const expiryKey = isExpired
    ? 'accessTokens.row.expiredAt'
    : 'accessTokens.row.expiresAt'

  return (
    <li className={styles.row} data-status={status}>
      <div className={styles.body}>
        <div className={styles.head}>
          <span className={styles.name}>{name}</span>
          <code className={styles.prefix} title={t('accessTokens.row.prefix')}>
            {prefix}…
          </code>
          {isRevoked && <Badge>{t('accessTokens.row.revoked')}</Badge>}
          {isExpired && <Badge>{t('accessTokens.row.expired')}</Badge>}
        </div>
        <AccessTokenScopes scopes={scopes} />
        <p className={styles.meta}>
          {!isRevoked && (
            <span>
              {expiresAt === null
                ? t('accessTokens.row.noExpiry')
                : t(expiryKey, { date: formatDate(expiresAt, i18n.language) })}
            </span>
          )}
          <span>
            {lastUsedAt === null
              ? t('accessTokens.row.neverUsed')
              : t('accessTokens.row.lastUsed', {
                  date: formatDateTime(lastUsedAt, i18n.language),
                })}
          </span>
        </p>
      </div>
      {!isRevoked && <RevokeAccessTokenControl token={token} />}
    </li>
  )
}
