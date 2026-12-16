import type { CommandId } from './command-id.types'
import type { CommandRunner } from './command-runner.types'

export type CommandRunners = Record<CommandId, CommandRunner>
