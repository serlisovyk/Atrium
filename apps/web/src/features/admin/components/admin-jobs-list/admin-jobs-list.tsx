import { AdminJobItem } from '../admin-job-item'
import type { AdminJobsListProps } from '../../types'
import styles from './admin-jobs-list.module.css'

export function AdminJobsList({ jobs }: AdminJobsListProps) {
  return (
    <ul className={styles.list}>
      {jobs.map((job) => (
        <AdminJobItem key={job.name} job={job} />
      ))}
    </ul>
  )
}
