import {
  DAYS_PER_WEEK,
  MS_PER_DAY,
  MS_PER_MINUTE,
  MS_PER_SECOND,
} from '@shared/constants'

export const DEFAULT_REDIS_PORT = 6379

export const SECURE_REDIS_PROTOCOL = 'rediss:'

export const JOB_ATTEMPTS = 3

export const JOB_BACKOFF_DELAY_MS = MS_PER_MINUTE

export const KEPT_COMPLETED_JOBS = 50

export const KEPT_FAILED_JOBS = 200

export const KEPT_FAILED_JOBS_AGE_SECONDS =
  (DAYS_PER_WEEK * MS_PER_DAY) / MS_PER_SECOND

export const DEFAULT_JOB_OPTIONS = {
  attempts: JOB_ATTEMPTS,
  backoff: { type: 'exponential', delay: JOB_BACKOFF_DELAY_MS },
  removeOnComplete: { count: KEPT_COMPLETED_JOBS },
  removeOnFail: { count: KEPT_FAILED_JOBS, age: KEPT_FAILED_JOBS_AGE_SECONDS },
} as const
