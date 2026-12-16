import { describe, expect, test } from 'vitest'
import {
  ACCOUNT_COMMAND,
  NEW_TASK_COMMAND,
  THEME_COMMAND,
  translate,
} from '../../testing/command.fixture'
import { matchCommands } from './match-commands'

const COMMANDS = [NEW_TASK_COMMAND, THEME_COMMAND, ACCOUNT_COMMAND]

function find(term: string) {
  return matchCommands(COMMANDS, term, translate).map(({ id }) => id)
}

describe('matchCommands', () => {
  test('finds a command by the beginning of a word of its name', () => {
    expect(find('створ')).toEqual(['newTask'])
    expect(find('змін')).toEqual(['theme'])
  })

  test('finds a command by a keyword', () => {
    expect(find('тема')).toEqual(['theme'])
    expect(find('profile')).toEqual(['account'])
  })

  test('finds a command by a keyword of another language', () => {
    expect(find('theme')).toEqual(['theme'])
  })

  test('ignores the case and the spaces around the text', () => {
    expect(find(' СТВОР ')).toEqual(['newTask'])
  })

  test('wants every word of the text to begin a word of the command', () => {
    expect(find('змінити те')).toEqual(['theme'])
    expect(find('змінити зад')).toEqual([])
  })

  test('does not match the middle of a word', () => {
    expect(find('ема')).toEqual([])
  })

  test('keeps the order of the commands', () => {
    expect(find('t')).toEqual(['newTask', 'theme'])
  })

  test('returns every command for an empty text', () => {
    expect(find('')).toEqual(['newTask', 'theme', 'account'])
  })
})
