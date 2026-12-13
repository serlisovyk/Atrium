import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useFiltersPanel } from '../../hooks'
import type { FiltersPanelProps } from '../../types'
import styles from './filters-panel.module.css'

export function FiltersPanel({ activeCount, children }: FiltersPanelProps) {
  const { t } = useTranslation()

  const {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handlePanelKeyDown,
  } = useFiltersPanel()

  const label = t('common.filters.button')

  return (
    <>
      <Button
        ref={triggerRef}
        variant="secondary"
        className={styles.trigger}
        aria-expanded={isOpen}
        aria-controls={panelId}
        popoverTarget={panelId}
        onClick={handleTriggerClick}
      >
        <SlidersHorizontal
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        {label}
        {activeCount > 0 && (
          <>
            {' '}
            <span className={styles.count}>{activeCount}</span>
          </>
        )}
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
        onKeyDown={handlePanelKeyDown}
      >
        <div className={styles.fields}>{children}</div>
      </div>
    </>
  )
}
