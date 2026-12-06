import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { AuthCard, useSessionQuery } from '@features/auth'
import { useInvitePreviewQuery } from '../../queries'
import { InviteDetails } from '../invite-details'
import { InviteGuestActions } from '../invite-guest-actions'
import { InviteJoin } from '../invite-join'
import type { InviteScreenProps } from '../../types'

export function InviteScreen({ token, invalidLink }: InviteScreenProps) {
  const { t } = useTranslation()

  const { user, isPending: isSessionPending } = useSessionQuery()

  const {
    invite,
    isPending: isPreviewPending,
    isInvalid,
    isError,
    refetch,
  } = useInvitePreviewQuery(token)

  if (isInvalid) return invalidLink

  const isPending = isSessionPending || isPreviewPending

  const isReady = invite !== undefined && !isSessionPending

  return (
    <AuthCard title={t('invite.title')}>
      {isPending && <Spinner label={t('invite.loading')} />}
      {isError && (
        <LoadError
          message={t('invite.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {isReady && <InviteDetails invite={invite} />}
      {isReady && user && <InviteJoin token={token} />}
      {isReady && !user && <InviteGuestActions />}
    </AuthCard>
  )
}
