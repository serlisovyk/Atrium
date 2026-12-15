import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { ACCESSIBILITY_SWITCHES } from '../../constants'
import {
  useAccessibility,
  useResetAccessibility,
  useSetAccessibility,
} from '../../hooks'
import { AccessibilitySwitch } from '../accessibility-switch'
import { TextSizePicker } from '../text-size-picker'
import styles from './accessibility-settings.module.css'

export function AccessibilitySettings() {
  const { t } = useTranslation()

  const settings = useAccessibility()
  const setAccessibility = useSetAccessibility()
  const resetAccessibility = useResetAccessibility()

  return (
    <div className={styles.settings}>
      <TextSizePicker />
      <div className={styles.switches}>
        {ACCESSIBILITY_SWITCHES.map(({ name, icon }) => (
          <AccessibilitySwitch
            key={name}
            icon={icon}
            label={t(`preferences.accessibility.${name}.label`)}
            hint={t(`preferences.accessibility.${name}.hint`)}
            isChecked={settings[name]}
            onChange={(isChecked) => setAccessibility({ [name]: isChecked })}
          />
        ))}
      </div>
      <Button className={styles.reset} onClick={resetAccessibility}>
        {t('preferences.accessibility.reset')}
      </Button>
    </div>
  )
}
