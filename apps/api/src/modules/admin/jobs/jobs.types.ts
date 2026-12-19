import type { Job, JobSchedulerJson } from 'bullmq'

export type JobScheduler = Pick<JobSchedulerJson, 'name' | 'pattern' | 'next'>

export type CompletedJob = Pick<
  Job,
  'name' | 'processedOn' | 'finishedOn' | 'returnvalue'
>

export type FailedJob = Pick<Job, 'name' | 'finishedOn' | 'failedReason'>

export type FinishedJob = Pick<Job, 'name' | 'finishedOn'>
