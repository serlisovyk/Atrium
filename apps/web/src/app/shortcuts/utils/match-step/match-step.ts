import type { ShortcutStep } from '../../types'

export function matchStep(event: KeyboardEvent, step: ShortcutStep | undefined) {
  if (!step) return false

  const hasMod = event.ctrlKey || event.metaKey

  if ('key' in step) return event.key === step.key && !hasMod

  if (event.code !== step.code || event.shiftKey) return false

  return hasMod === Boolean(step.withMod)
}
