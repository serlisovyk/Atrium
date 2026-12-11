import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import type { StartSprintControlProps } from '../../types'
import { StartSprintForm } from '../start-sprint-form'

export function StartSprintControl(props: StartSprintControlProps) {
  const { projectKey, sprint, today, isBlocked, blockedHintId } = props

  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const open = () => {
    if (isBlocked) return

    setIsOpen(true)
  }

  return (
    <>
      <Button
        variant="secondary"
        aria-disabled={isBlocked}
        aria-describedby={isBlocked ? blockedHintId : undefined}
        aria-label={t('sprints.actions.start', { name: sprint.name })}
        onClick={open}
      >
        {t('sprints.start.label')}
      </Button>
      <Dialog
        title={t('sprints.start.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <StartSprintForm
          projectKey={projectKey}
          sprint={sprint}
          today={today}
          onStarted={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  )
}
