export const BASE_BRANCH = 'main'

export const COMMAND_LIMIT = 6000

export const PATH_SEPARATOR = ' '

export const GIT_MAX_BUFFER = 64 * 1024 * 1024

export const SECOND_MS = 1000

export const MINUTE_MS = 60_000

export const PRETTIER_CONFIG_FILES = ['.prettierrc', '.prettierignore']

export const FULL_FLAG = '--full'

export const STATIC_STEPS = [
  { name: 'lint:css', commands: ['pnpm lint:css'] },
  { name: 'docs:check', commands: ['pnpm docs:check'] },
]

export const GENERATED_FILES = ['apps/web/src/app/route-tree.gen.ts']

export const BUILD_STEP = { name: 'build', commands: ['pnpm build'] }

export const TYPECHECK_STEP = { name: 'typecheck', commands: ['pnpm typecheck'] }

export const LINT_FILE_PATTERN = /\.(js|cjs|mjs|ts|tsx|mts)$/

export const LINT_DEPENDENCY_PATTERN = /eslint|^(globals|typescript)$/

export const ESLINT_CONFIG_PATTERN = /^eslint\.config\.[^/]+$/

export const ESLINT_COMMAND =
  'pnpm exec eslint --cache --cache-strategy content --cache-location node_modules/.cache/eslint/ --no-warn-ignored'

export const WORKSPACE_FOLDERS = ['apps', 'packages']

export const WORKSPACE_SCOPE = '@atrium/'

export const ALL_PACKAGES_FOLDERS = ['packages/shared/']

export const SCRIPTS_FOLDER = 'scripts/'

export const ROOT_CONFIG_PATTERN =
  /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig[^/]*|(vitest|eslint)\.config\.[^/]+)$/

export const PACKAGE_SEPARATOR = ', '

export const DOCS_FOLDER = 'ai/'

export const DOCS_FILE_PATTERN = /\.md$/
