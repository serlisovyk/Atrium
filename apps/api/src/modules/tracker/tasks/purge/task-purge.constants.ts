import { TRASH_RETENTION_DAYS } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'

export const TRASH_PURGE_BATCH_SIZE = 500

export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * MS_PER_DAY

export const TRASH_PURGE_ORDER = [{ deletedAt: 'asc' }, { id: 'asc' }] as const
