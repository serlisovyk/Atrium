import { Palette, Plus, UserRound } from 'lucide-react'
import type { Command, CommandTextKey, CommandTranslate } from '../types'

const TEXTS: Partial<Record<CommandTextKey, string>> = {
  'commands.newTask.title': 'Створити задачу',
  'commands.newTask.keywords': 'нова додати task create',
  'commands.theme.title': 'Змінити тему',
  'commands.theme.keywords': 'тема оформлення theme dark',
  'commands.account.title': 'Акаунт',
  'commands.account.keywords': 'профіль account profile',
}

export const translate: CommandTranslate = (key) => TEXTS[key] ?? ''

export const NEW_TASK_COMMAND: Command = {
  id: 'newTask',
  icon: Plus,
  run: () => undefined,
}

export const THEME_COMMAND: Command = {
  id: 'theme',
  icon: Palette,
  run: () => undefined,
}

export const ACCOUNT_COMMAND: Command = {
  id: 'account',
  icon: UserRound,
  run: () => undefined,
}
