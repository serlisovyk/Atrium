import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { TEXT_SIZE_PERCENT, TEXT_SIZES } from '../../constants'
import { useAccessibility, useSetAccessibility } from '../../hooks'
import { TextSizeCard } from '../text-size-card'
import styles from './text-size-picker.module.css'

export function TextSizePicker() {
  const { t } = useTranslation()

  const name = useId()

  const { textSize } = useAccessibility()
  const setAccessibility = useSetAccessibility()

  return (
    <div className={styles.picker}>
      <div
        role="radiogroup"
        aria-label={t('preferences.accessibility.textSize.label')}
        className={styles.group}
      >
        {TEXT_SIZES.map((size) => (
          <TextSizeCard
            key={size}
            name={name}
            size={size}
            label={t(`preferences.accessibility.textSize.${size}`)}
            percent={TEXT_SIZE_PERCENT[size]}
            isChecked={textSize === size}
            onSelect={() => setAccessibility({ textSize: size })}
          />
        ))}
      </div>
    </div>
  )
}
