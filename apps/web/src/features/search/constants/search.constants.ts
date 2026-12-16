import type { CommandTargetKind } from '@features/commands'

export const SEARCH_DELAY_MS = 200

export const COMMANDS_PREFIX = '>'

export const STEP_PLACEHOLDER_KEYS = {
  project: 'search.step.project',
  activeProject: 'search.step.project',
  workspace: 'search.step.workspace',
} as const satisfies Record<CommandTargetKind, string>
