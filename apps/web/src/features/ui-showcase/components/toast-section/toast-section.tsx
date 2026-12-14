import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Toast } from '@atrium/ui'
import { TOAST_STAYS_OPEN } from '../../constants'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function ToastSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const [isOpen, setIsOpen] = useState(true)
  const [isLongOpen, setIsLongOpen] = useState(true)

  return (
    <>
      <ShowcaseExample title="Closes by itself, by the button, or after the pointer leaves">
        <Button onClick={() => setIsOpen(true)}>Show again</Button>
        <Toast
          message={samples.title}
          closeLabel={t('shell.close')}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an action and a long message, stays open">
        <Button onClick={() => setIsLongOpen(true)}>Show again</Button>
        <Toast
          message={samples.longText}
          closeLabel={t('shell.close')}
          action={<Button variant="ghost">{samples.title}</Button>}
          duration={TOAST_STAYS_OPEN}
          isOpen={isLongOpen}
          onClose={() => setIsLongOpen(false)}
        />
      </ShowcaseExample>
    </>
  )
}
