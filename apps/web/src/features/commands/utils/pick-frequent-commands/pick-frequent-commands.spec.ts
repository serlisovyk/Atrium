import { describe, expect, test } from 'vitest'
import {
  ACCOUNT_COMMAND,
  NEW_TASK_COMMAND,
  THEME_COMMAND,
} from '../../testing/command.fixture'
import { pickFrequentCommands } from './pick-frequent-commands'

const COMMANDS = [NEW_TASK_COMMAND, THEME_COMMAND, ACCOUNT_COMMAND]

function pick(usage: Record<string, number>, max: number) {
  return pickFrequentCommands(COMMANDS, usage, max).map(({ id }) => id)
}

describe('pickFrequentCommands', () => {
  test('puts the most used command first', () => {
    expect(pick({ account: 5, theme: 2 }, 3)).toEqual([
      'account',
      'theme',
      'newTask',
    ])
  })

  test('keeps the order of the registry among the same counts, none included', () => {
    expect(pick({}, 3)).toEqual(['newTask', 'theme', 'account'])
    expect(pick({ account: 1, theme: 1 }, 3)).toEqual([
      'theme',
      'account',
      'newTask',
    ])
  })

  test('cuts the list at the cap', () => {
    expect(pick({ account: 5 }, 2)).toEqual(['account', 'newTask'])
  })

  test('ignores the count of a command that is not in the list', () => {
    expect(pick({ signOut: 9 }, 3)).toEqual(['newTask', 'theme', 'account'])
  })
})
