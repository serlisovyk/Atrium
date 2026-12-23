import type { Job } from 'bullmq'

export type JobAttempt = Pick<Job, 'name' | 'id' | 'attemptsMade' | 'opts'>
