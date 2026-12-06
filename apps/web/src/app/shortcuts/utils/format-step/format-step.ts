import type { ShortcutStep } from '../../types'

const CODE_PREFIX = 'Key'

export function formatStep(step: ShortcutStep, isMac: boolean) {
  if ('key' in step) return step.key

  const letter = step.code.replace(CODE_PREFIX, '')

  if (!step.withMod) return letter

  if (isMac) return `⌘${letter}`

  return `Ctrl+${letter}`
}
