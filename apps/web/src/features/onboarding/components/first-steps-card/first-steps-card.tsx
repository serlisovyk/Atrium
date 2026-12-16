import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { CreateSampleProjectButton } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useFirstSteps } from '../../hooks'
import { FirstStepItem } from '../first-step-item'
import type { FirstStepsCardProps } from '../../types'
import styles from './first-steps-card.module.css'

export function FirstStepsCard({ onHide }: FirstStepsCardProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { isVisible, steps, firstProjectKey } = useFirstSteps()

  if (!isVisible) return

  const taskLink =
    firstProjectKey === undefined
      ? ({ to: ROUTES.PROJECTS, params: { slug } } as const)
      : ({ to: ROUTES.PROJECT, params: { slug, key: firstProjectKey } } as const)

  return (
    <Card
      title={t('onboarding.title')}
      footer={
        <>
          <CreateSampleProjectButton />
          <Button variant="ghost" onClick={onHide}>
            {t('onboarding.hide')}
          </Button>
        </>
      }
    >
      <p>{t('onboarding.description')}</p>
      <ol className={styles.steps}>
        <FirstStepItem isDone={steps.project}>
          <Link to={ROUTES.PROJECTS} params={{ slug }}>
            {t('onboarding.steps.project')}
          </Link>
        </FirstStepItem>
        <FirstStepItem isDone={steps.task}>
          <Link {...taskLink}>{t('onboarding.steps.task')}</Link>
        </FirstStepItem>
        <FirstStepItem isDone={steps.invite}>
          <Link to={ROUTES.MEMBERS} params={{ slug }}>
            {t('onboarding.steps.invite')}
          </Link>
        </FirstStepItem>
      </ol>
    </Card>
  )
}
