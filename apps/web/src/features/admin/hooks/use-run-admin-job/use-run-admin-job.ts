import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { useRunJobMutation } from '../../queries'
import type { RunAdminJobOptions } from '../../types'

export function useRunAdminJob({ job, onQueued }: RunAdminJobOptions) {
  const { runJob, isPending, isError, error } = useRunJobMutation()

  const isConflict = isError && parseApiError(error).code === ERROR_CODE.CONFLICT

  const run = () => {
    runJob(job.name, {
      onSuccess: () => onQueued(job),
      onError: (failure) => {
        if (parseApiError(failure).code === ERROR_CODE.CONFLICT) onQueued(job)
      },
    })
  }

  return { run, isPending, isConflict, isFailed: isError && !isConflict }
}
