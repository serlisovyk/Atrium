import { ChevronDown, ChevronRight } from 'lucide-react'
import { useId } from 'react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { useBurndownOpen } from '../../hooks'
import type { SprintBurndownProps } from '../../types'
import { BurndownChart } from '../burndown-chart'
import styles from './sprint-burndown.module.css'

export function SprintBurndown(props: SprintBurndownProps) {
  const { projectKey, sprintId, sprintName, today, title, level, isRemembered } =
    props

  const regionId = useId()

  const { isOpen, toggle } = useBurndownOpen(projectKey, isRemembered)

  const Heading = level === 2 ? 'h2' : 'h3'

  const Chevron = isOpen ? ChevronDown : ChevronRight

  return (
    <section className={styles.section}>
      <Heading className={styles.heading}>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={regionId}
          className={styles.toggle}
          onClick={toggle}
        >
          <Chevron
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          {title}
        </button>
      </Heading>
      <div id={regionId} hidden={!isOpen} className={styles.body}>
        {isOpen && (
          <BurndownChart
            projectKey={projectKey}
            sprintId={sprintId}
            sprintName={sprintName}
            today={today}
          />
        )}
      </div>
    </section>
  )
}
