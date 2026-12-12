import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH, MultiSelectField } from '@atrium/ui'
import { useTaskListFiltersPanel } from '../../hooks'
import type { TaskListFiltersPanelProps } from '../../types'
import styles from './task-list-filters-panel.module.css'

export function TaskListFiltersPanel({
  fields,
  activeCount,
  onChange,
}: TaskListFiltersPanelProps) {
  const { t } = useTranslation()

  const {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handlePanelKeyDown,
  } = useTaskListFiltersPanel()

  const label = t('taskList.filters.button')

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
        <div className={styles.fields}>
          {fields.map(({ field, label: fieldLabel, options, value }) => (
            <MultiSelectField
              key={field}
              label={fieldLabel}
              options={options}
              value={value}
              emptyText={t('taskList.filters.empty')}
              removeText={(name) => t('taskList.filters.remove', { name })}
              onChange={(values) => onChange(field, values)}
            />
          ))}
        </div>
      </div>
    </>
  )
}
