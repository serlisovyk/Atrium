export const DEMO_EMAIL_DOMAIN = '@demo.test'

export const DEMO_SLUG_PREFIX = 'demo-'

export const DEMO_RESET_FLAG = '--reset'

export const DEMO_ADMIN_EMAIL = `admin${DEMO_EMAIL_DOMAIN}`

export const DEMO_PRODUCTION_MESSAGE =
  'The demo seed creates test data and never runs with NODE_ENV=production'

export const DEMO_EXISTS_MESSAGE = `The demo data already exists and nothing was changed. Run it with ${DEMO_RESET_FLAG} to delete it and create it again.`

export const DEMO_ADMIN_HINT = `ADMIN_EMAIL is not on ${DEMO_EMAIL_DOMAIN}, so no admin was created and the admin scenarios were skipped (bans, reset links). Set ADMIN_EMAIL=${DEMO_ADMIN_EMAIL} in apps/api/.env and run the seed with ${DEMO_RESET_FLAG}.`

export const INVITE_PATH = '/invite'

export const DEMO_CLOCK_GAP_MS = 150

export const DEMO_CLOCK_DEFAULT_HOUR = 9

export const DEMO_FUTURE_MESSAGE = 'The virtual moment is in the future:'

export const COLUMN_GAP = '  '

export const DATE_ONLY_LENGTH = 10
