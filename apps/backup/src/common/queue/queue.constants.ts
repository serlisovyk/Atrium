export const DEFAULT_REDIS_PORT = 6379

export const SECURE_REDIS_PROTOCOL = 'rediss:'

export const JOB_ATTEMPTS = 3

export const JOB_BACKOFF_DELAY_MS = 60_000

export const KEPT_COMPLETED_JOBS = 50

export const KEPT_FAILED_JOBS = 200

export const KEPT_FAILED_JOBS_AGE_SECONDS = 7 * 24 * 60 * 60

export const DEFAULT_JOB_OPTIONS = {
  attempts: JOB_ATTEMPTS,
  backoff: { type: 'exponential', delay: JOB_BACKOFF_DELAY_MS },
  removeOnComplete: { count: KEPT_COMPLETED_JOBS },
  removeOnFail: { count: KEPT_FAILED_JOBS, age: KEPT_FAILED_JOBS_AGE_SECONDS },
} as const
