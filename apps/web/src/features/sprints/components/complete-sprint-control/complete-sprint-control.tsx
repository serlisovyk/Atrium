import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import type { CompleteSprintControlProps } from '../../types'
import { CompleteSprintForm } from '../complete-sprint-form'

export function CompleteSprintControl(props: CompleteSprintControlProps) {
  const { projectKey, sprint, openCount, plannedSprints, onCompleted } = props

  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const handleCompleted = () => {
    setIsOpen(false)
    onCompleted?.()
  }

  return (
    <>
      <Button
        variant="secondary"
        aria-label={t('sprints.actions.complete', { name: sprint.name })}
        onClick={() => setIsOpen(true)}
      >
        {t('sprints.complete.label')}
      </Button>
      <Dialog
        title={t('sprints.complete.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <CompleteSprintForm
          projectKey={projectKey}
          sprint={sprint}
          openCount={openCount}
          plannedSprints={plannedSprints}
          onCompleted={handleCompleted}
        />
      </Dialog>
    </>
  )
}
