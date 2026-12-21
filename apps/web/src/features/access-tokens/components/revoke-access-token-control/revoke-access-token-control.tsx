import { Ban } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import { useRevokeAccessToken } from '../../hooks'
import type { RevokeAccessTokenControlProps } from '../../types'

export function RevokeAccessTokenControl({ token }: RevokeAccessTokenControlProps) {
  const { t } = useTranslation()

  const { revoke } = useRevokeAccessToken(token.id)

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Ban}
        label={t('accessTokens.revoke.action', { name: token.name })}
        onClick={() => setIsOpen(true)}
      />
      <ConfirmDialog
        title={t('accessTokens.revoke.title')}
        description={t('accessTokens.revoke.description', { name: token.name })}
        confirmLabel={t('accessTokens.revoke.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={revoke}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
