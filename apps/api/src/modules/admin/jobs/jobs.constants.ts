import { BACKUP_QUEUE } from '@atrium/shared'
import { MAINTENANCE_QUEUE } from '@modules/platform/maintenance'

export const JOB_NOT_FOUND_MESSAGE = 'Job not found'

export const JOB_ALREADY_RUNNING_MESSAGE =
  'A run of the job is already waiting or running'

export const EMPTY_JOB_DATA = {}

export const JOB_QUEUE_NAMES = [MAINTENANCE_QUEUE, BACKUP_QUEUE]

export const JOB_QUEUES_TOKEN = 'JOB_QUEUES'
