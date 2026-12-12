import { Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { Markdown } from '@shared/markdown'
import { useProjectDescription } from '../../hooks'
import type { ProjectDescriptionProps } from '../../types'
import styles from './project-description.module.css'

export function ProjectDescription({ description }: ProjectDescriptionProps) {
  const { t } = useTranslation()

  const {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
  } = useProjectDescription()

  if (!description) return

  const label = t('projects.descriptionButton')

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        popoverTarget={panelId}
        onClick={handleTriggerClick}
      >
        <Info
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </Button>
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        role="region"
        aria-label={label}
        tabIndex={-1}
        className={styles.panel}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
      >
        <Markdown>{description}</Markdown>
      </div>
    </>
  )
}
