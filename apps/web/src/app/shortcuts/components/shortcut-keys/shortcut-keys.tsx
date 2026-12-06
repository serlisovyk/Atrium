import { isMacPlatform } from '@shared/utils/is-mac-platform'
import type { ShortcutKeysProps } from '../../types'
import { findShortcut, formatStep } from '../../utils'
import styles from './shortcut-keys.module.css'

export function ShortcutKeys({ id }: ShortcutKeysProps) {
  const steps = findShortcut(id)?.steps ?? []

  const isMac = isMacPlatform()

  return (
    <span className={styles.keys}>
      {steps.map((step) => {
        const text = formatStep(step, isMac)

        return (
          <kbd key={text} className={styles.key}>
            {text}
          </kbd>
        )
      })}
    </span>
  )
}
