import { SegmentedSwitch } from '@atrium/ui'
import { LANGUAGES } from '@shared/i18n'
import {
  SHOWCASE_LANGUAGE_LABELS,
  SHOWCASE_THEME_LABELS,
  SHOWCASE_THEMES,
  SHOWCASE_WIDTH_LABELS,
  SHOWCASE_WIDTHS,
} from '../../constants'
import { useShowcaseLanguage, useShowcaseTheme } from '../../hooks'
import type { ShowcaseToolbarProps } from '../../types'
import styles from './showcase-toolbar.module.css'

export function ShowcaseToolbar({ width, onWidthChange }: ShowcaseToolbarProps) {
  const { theme, changeTheme } = useShowcaseTheme()
  const { language, changeLanguage } = useShowcaseLanguage()

  const themeOptions = SHOWCASE_THEMES.map((value) => ({
    value,
    label: SHOWCASE_THEME_LABELS[value],
  }))

  const languageOptions = LANGUAGES.map((value) => ({
    value,
    label: SHOWCASE_LANGUAGE_LABELS[value],
  }))

  const widthOptions = SHOWCASE_WIDTHS.map((value) => ({
    value,
    label: SHOWCASE_WIDTH_LABELS[value],
  }))

  return (
    <div className={styles.toolbar}>
      <SegmentedSwitch
        label="Theme"
        options={themeOptions}
        value={theme}
        onChange={changeTheme}
      />
      <SegmentedSwitch
        label="Language"
        options={languageOptions}
        value={language}
        onChange={changeLanguage}
      />
      <SegmentedSwitch
        label="Width"
        options={widthOptions}
        value={width}
        onChange={onWidthChange}
      />
    </div>
  )
}
