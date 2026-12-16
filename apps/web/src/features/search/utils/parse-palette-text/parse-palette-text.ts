import { COMMANDS_PREFIX } from '../../constants'
import type { PaletteText } from '../../types'

export function parsePaletteText(text: string): PaletteText {
  const trimmed = text.trim()

  if (!trimmed.startsWith(COMMANDS_PREFIX)) {
    return { isCommandsOnly: false, term: trimmed }
  }

  return { isCommandsOnly: true, term: trimmed.slice(COMMANDS_PREFIX.length).trim() }
}
