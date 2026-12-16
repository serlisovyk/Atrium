import { SEARCH_QUERY_MIN_LENGTH } from '@atrium/shared'
import {
  FREQUENT_COMMANDS_MAX,
  matchCommands,
  pickFrequentCommands,
  type Command,
} from '@features/commands'
import type { ShownCommandsInput } from '../../types'

export function getShownCommands(input: ShownCommandsInput): readonly Command[] {
  const { commands, usage, translate, term, isCommandsOnly } = input

  if (isCommandsOnly) return matchCommands(commands, term, translate)

  if (term === '') {
    return pickFrequentCommands(commands, usage, FREQUENT_COMMANDS_MAX)
  }

  if (term.length < SEARCH_QUERY_MIN_LENGTH) return []

  return matchCommands(commands, term, translate)
}
