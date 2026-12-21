import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import { CreateAccessTokenDialogContent } from '../create-access-token-dialog-content'

export function CreateAccessTokenControl() {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const [contentKey, setContentKey] = useState(0)

  const close = () => {
    setIsOpen(false)
    setContentKey((count) => count + 1)
  }

  return (
    <>
      <Button variant="primary" onClick={() => setIsOpen(true)}>
        {t('accessTokens.create.label')}
      </Button>
      <Dialog
        title={t('accessTokens.create.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={close}
      >
        <CreateAccessTokenDialogContent key={contentKey} onClose={close} />
      </Dialog>
    </>
  )
}
