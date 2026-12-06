import { useId, type KeyboardEvent } from 'react'
import { ICON_STROKE_WIDTH } from '@ui/constants'
import { wrapIndex } from '@ui/utils/wrap-index'
import type { SegmentedSwitchProps, SegmentedSwitchStyle } from '../../types'
import { getArrowStep } from './utils'
import styles from './segmented-switch.module.css'

export function SegmentedSwitch<Value extends string>({
  label,
  options,
  value,
  onChange,
  isDisabled = false,
}: SegmentedSwitchProps<Value>) {
  const name = useId()

  const selectedIndex = options.findIndex((option) => option.value === value)

  const groupStyle: SegmentedSwitchStyle = {
    '--segment-count': options.length,
    '--segment-index': selectedIndex,
  }

  const handleChange = (optionValue: Value) => {
    if (isDisabled) return

    onChange(optionValue)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = getArrowStep(event.key)

    if (isDisabled || step === 0) return

    event.preventDefault()

    const nextIndex = wrapIndex(selectedIndex + step, options.length)

    const nextOption = options[nextIndex]

    if (!nextOption) return

    onChange(nextOption.value)
    event.currentTarget.querySelectorAll('input')[nextIndex]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={isDisabled}
      className={styles.group}
      style={groupStyle}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.highlight} aria-hidden="true" />
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => (
        <label key={optionValue} className={styles.segment}>
          <input
            type="radio"
            name={name}
            value={optionValue}
            checked={optionValue === value}
            disabled={isDisabled}
            className={styles.input}
            onChange={() => handleChange(optionValue)}
          />
          {Icon && (
            <Icon
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          )}
          {optionLabel}
        </label>
      ))}
    </div>
  )
}
