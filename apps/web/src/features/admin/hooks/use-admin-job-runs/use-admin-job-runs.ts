import { useEffect, useState } from 'react'
import type { AdminJob } from '@atrium/shared'
import { JOB_POLL_LIMIT_MS } from '../../constants'
import { getJobSignature } from '../../utils'
import type { JobRuns } from '../../types'

export function useAdminJobRuns() {
  const [runs, setRuns] = useState<JobRuns>({})

  useEffect(() => {
    const timers = Object.entries(runs)
      .filter(([, { isStale }]) => !isStale)
      .map(([name, run]) => {
        const delay = Math.max(0, run.startedAt + JOB_POLL_LIMIT_MS - Date.now())

        return setTimeout(() => {
          setRuns((current) => {
            const latest = current[name]

            if (latest?.startedAt !== run.startedAt) return current

            return { ...current, [name]: { ...latest, isStale: true } }
          })
        }, delay)
      })

    return () => timers.forEach(clearTimeout)
  }, [runs])

  const watch = (job: AdminJob) => {
    setRuns((current) => ({
      ...current,
      [job.name]: {
        signature: getJobSignature(job),
        startedAt: Date.now(),
        isStale: false,
      },
    }))
  }

  return { runs, watch }
}
