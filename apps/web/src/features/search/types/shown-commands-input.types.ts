import type { Command, CommandTranslate } from '@features/commands'
import type { CommandUsage } from '@shared/command-usage'
import type { PaletteText } from './palette-text.types'

export interface ShownCommandsInput extends PaletteText {
  commands: readonly Command[]
  usage: CommandUsage
  translate: CommandTranslate
}
