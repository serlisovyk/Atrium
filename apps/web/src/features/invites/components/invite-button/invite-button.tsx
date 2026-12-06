import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useInviteRoles } from '../../hooks'
import { InviteDialog } from '../invite-dialog'

export function InviteButton() {
  const { t } = useTranslation()

  const roles = useInviteRoles()

  const [isOpen, setIsOpen] = useState(false)

  if (roles.length === 0) return

  return (
    <>
      <Button variant="primary" onClick={() => setIsOpen(true)}>
        {t('invites.open')}
      </Button>
      <InviteDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
