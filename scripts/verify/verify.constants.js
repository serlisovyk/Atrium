export const BASE_BRANCH = 'main'

export const COMMAND_LIMIT = 6000

export const PATH_SEPARATOR = ' '

export const GIT_MAX_BUFFER = 64 * 1024 * 1024

export const SECOND_MS = 1000

export const MINUTE_MS = 60_000

export const PRETTIER_CONFIG_FILES = ['.prettierrc', '.prettierignore']

export const FULL_FLAG = '--full'

export const STATIC_STEPS = [
  { name: 'lint', commands: ['pnpm lint'] },
  { name: 'lint:css', commands: ['pnpm lint:css'] },
  { name: 'docs:check', commands: ['pnpm docs:check'] },
]

export const SEQUENTIAL_STEPS = [
  { name: 'build', commands: ['pnpm build'] },
  { name: 'typecheck', commands: ['pnpm typecheck'] },
  { name: 'test', commands: ['pnpm test'] },
]
