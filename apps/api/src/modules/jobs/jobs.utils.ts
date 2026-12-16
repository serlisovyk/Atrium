import {
  jobResultSchema,
  type AdminJob,
  type AdminJobError,
  type AdminJobRun,
  type JobResult,
} from '@atrium/shared'
import type { CompletedJob, FailedJob, JobScheduler } from './jobs.types'

interface FinishedJob {
  name: string
  finishedOn?: number
}

function toIsoOrNull(time: number | undefined): string | null {
  if (time === undefined) return null

  return new Date(time).toISOString()
}

function toJobResult(value: unknown): JobResult | null {
  const parsed = jobResultSchema.safeParse(value)

  if (!parsed.success) return null

  return parsed.data
}

function findNewest<T extends FinishedJob>(jobs: T[], name: string): T | undefined {
  return jobs
    .filter((job) => job.name === name)
    .toSorted((a, b) => (b.finishedOn ?? 0) - (a.finishedOn ?? 0))[0]
}

function toLastRun(job: CompletedJob | undefined): AdminJobRun | null {
  if (job?.finishedOn === undefined) return null

  const { finishedOn, processedOn = finishedOn } = job

  return {
    finishedAt: new Date(finishedOn).toISOString(),
    durationMs: finishedOn - processedOn,
    result: toJobResult(job.returnvalue),
  }
}

function toLastError(job: FailedJob | undefined): AdminJobError | null {
  if (job?.finishedOn === undefined) return null

  return {
    failedAt: new Date(job.finishedOn).toISOString(),
    message: job.failedReason,
  }
}

export function toAdminJob(
  queue: string,
  scheduler: JobScheduler,
  completed: CompletedJob[],
  failed: FailedJob[],
): AdminJob {
  const { name, pattern, next } = scheduler

  return {
    queue,
    name,
    pattern: pattern ?? null,
    nextRunAt: toIsoOrNull(next),
    lastRun: toLastRun(findNewest(completed, name)),
    lastError: toLastError(findNewest(failed, name)),
  }
}
