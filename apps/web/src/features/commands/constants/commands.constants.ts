import {
  Building2,
  FolderKanban,
  Globe,
  ListChecks,
  LogOut,
  Palette,
  Plus,
  Settings,
  UserRound,
} from 'lucide-react'
import type { CommandDefinition } from '../types'

export const FREQUENT_COMMANDS_MAX = 5

export const COMMAND_DEFINITIONS: readonly CommandDefinition[] = [
  { id: 'newTask', icon: Plus, access: 'editor', shortcutId: 'newTask' },
  { id: 'goProject', icon: FolderKanban, access: 'everyone', targetKind: 'project' },
  {
    id: 'goWorkspace',
    icon: Building2,
    access: 'everyone',
    targetKind: 'workspace',
  },
  { id: 'myTasks', icon: ListChecks, access: 'everyone', shortcutId: 'goMyTasks' },
  {
    id: 'workspaceSettings',
    icon: Settings,
    access: 'manager',
    shortcutId: 'goSettings',
  },
  { id: 'account', icon: UserRound, access: 'everyone' },
  { id: 'theme', icon: Palette, access: 'everyone' },
  { id: 'language', icon: Globe, access: 'everyone' },
  { id: 'signOut', icon: LogOut, access: 'everyone' },
]
