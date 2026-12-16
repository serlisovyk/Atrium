import { describe, expect, test } from 'vitest'
import {
  ACCOUNT_COMMAND,
  NEW_TASK_COMMAND,
  THEME_COMMAND,
  translate,
} from '@features/commands/testing'
import type { ShownCommandsInput } from '../../types'
import { getShownCommands } from './get-shown-commands'

const INPUT: ShownCommandsInput = {
  commands: [NEW_TASK_COMMAND, THEME_COMMAND, ACCOUNT_COMMAND],
  usage: {},
  translate,
  term: '',
  isCommandsOnly: false,
}

function ids(input: Partial<ShownCommandsInput>) {
  return getShownCommands({ ...INPUT, ...input }).map(({ id }) => id)
}

describe('getShownCommands', () => {
  test('shows the most used commands for an empty text', () => {
    expect(ids({ usage: { account: 2 } })).toEqual(['account', 'newTask', 'theme'])
  })

  test('caps the commands of an empty text', () => {
    expect(
      getShownCommands({ ...INPUT, commands: Array(8).fill(THEME_COMMAND) }),
    ).toHaveLength(5)
  })

  test('shows the commands that match a text of two characters', () => {
    expect(ids({ term: 'те' })).toEqual(['theme'])
  })

  test('shows no command for a text of one character', () => {
    expect(ids({ term: 'т' })).toEqual([])
  })

  test('shows every command for the lone prefix and filters after it', () => {
    expect(ids({ isCommandsOnly: true })).toEqual(['newTask', 'theme', 'account'])
    expect(ids({ isCommandsOnly: true, term: 'а' })).toEqual(['account'])
  })

  test('filters after the prefix from the first character', () => {
    expect(ids({ isCommandsOnly: true, term: 'a' })).toEqual(['account'])
  })
})
