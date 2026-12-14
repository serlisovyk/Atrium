import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function ConfirmDialogSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const [isOpen, setIsOpen] = useState(false)
  const [isLongOpen, setIsLongOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(0)

  const common = {
    confirmLabel: samples.title,
    cancelLabel: t('common.cancel'),
    closeLabel: t('shell.close'),
  }

  return (
    <>
      <ShowcaseExample title="Default, confirming closes it and counts">
        <Button onClick={() => setIsOpen(true)}>Open</Button>
        <p>Confirmed: {confirmed}</p>
        <ConfirmDialog
          {...common}
          title={samples.title}
          description={samples.description}
          isOpen={isOpen}
          onConfirm={() => {
            setConfirmed((count) => count + 1)
            setIsOpen(false)
          }}
          onClose={() => setIsOpen(false)}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <Button onClick={() => setIsLongOpen(true)}>Open</Button>
        <ConfirmDialog
          {...common}
          title={samples.longText}
          description={samples.longText}
          isOpen={isLongOpen}
          onConfirm={() => setIsLongOpen(false)}
          onClose={() => setIsLongOpen(false)}
        />
      </ShowcaseExample>
    </>
  )
}
