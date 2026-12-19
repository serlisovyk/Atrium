export const ALL_SPECS = 'all'

export const API_ROOT = 'apps/api/'

export const INTEGRATION_FOLDER = 'apps/api/tests/integration/'

export const INTEGRATION_SPEC_SUFFIX = '.integration.spec.ts'

export const REALTIME_EVENTS_FOLDER =
  'apps/api/tests/integration/platform/realtime-events/'

export const REALTIME_FEATURE = 'realtime'

export const FULL_SUITE_FOLDERS = [
  'apps/api/src/common/',
  'apps/api/src/shared/',
  'apps/api/src/app.',
  'apps/api/prisma/',
  'apps/api/tests/support/',
  'packages/shared/src/',
]

export const FULL_SUITE_FILES = [
  'apps/api/src/main.ts',
  'apps/api/vitest.config.mts',
  'apps/api/package.json',
  'pnpm-lock.yaml',
]

export const MODULE_PATTERN = /^apps\/api\/src\/modules\/([^/]+)\/(.+)$/

export const SCRIPTS_FOLDER = 'apps/api/src/scripts/'

export const SCRIPTS_SPEC_FOLDER = 'apps/api/tests/integration/scripts/'

export const BACKSLASH_PATTERN = /\\/g

export const BASE_BRANCH = 'main'
