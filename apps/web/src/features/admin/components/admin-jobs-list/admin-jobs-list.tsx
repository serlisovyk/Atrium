import { getJobRunState } from '../../utils'
import { AdminJobItem } from '../admin-job-item'
import type { AdminJobsListProps } from '../../types'
import styles from './admin-jobs-list.module.css'

export function AdminJobsList(props: AdminJobsListProps) {
  const { jobs, runs, onQueued, onRefresh } = props

  return (
    <ul className={styles.list}>
      {jobs.map((job) => (
        <AdminJobItem
          key={job.name}
          job={job}
          runState={getJobRunState(job, runs)}
          onQueued={onQueued}
          onRefresh={onRefresh}
        />
      ))}
    </ul>
  )
}
