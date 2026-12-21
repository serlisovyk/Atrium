import { useTranslation } from 'react-i18next'
import { useShowToast } from '@shared/toast'
import { useRevokeAccessTokenMutation } from '../../queries'

export function useRevokeAccessToken(tokenId: string) {
  const { t } = useTranslation()

  const showToast = useShowToast()

  const { revokeAccessToken } = useRevokeAccessTokenMutation()

  const revoke = () => {
    revokeAccessToken(tokenId, {
      onError: () => showToast(t('accessTokens.revoke.error')),
    })
  }

  return { revoke }
}
