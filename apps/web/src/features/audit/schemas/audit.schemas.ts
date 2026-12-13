import { z } from 'zod'
import { AUDIT_EVENTS_PAGE_MAX, AUDIT_SEARCH_MAX_LENGTH } from '@atrium/shared'
import { splitFilterValue } from '@shared/filters'
import { AUDIT_GROUP } from '../constants'
import type { AuditSearchDays } from '../types'

const GROUP_IDS: readonly string[] = Object.values(AUDIT_GROUP)

const textSchema = z.union([z.string(), z.number(), z.boolean()]).transform(String)

function isGroupList(value: string) {
  const ids = splitFilterValue(value)

  return ids.length > 0 && ids.every((id) => GROUP_IDS.includes(id))
}

function dropReversedEnd<Search extends AuditSearchDays>(search: Search): Search {
  const { from, to } = search

  if (from === undefined || to === undefined || from <= to) return search

  return { ...search, to: undefined }
}

const auditSearchShape = z.object({
  q: textSchema
    .pipe(z.string().trim().min(1).max(AUDIT_SEARCH_MAX_LENGTH))
    .optional()
    .catch(undefined),
  group: textSchema.pipe(z.string().refine(isGroupList)).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(AUDIT_EVENTS_PAGE_MAX)
    .optional()
    .catch(undefined),
})

export const auditSearchSchema = auditSearchShape.transform(dropReversedEnd)

export const workspaceAuditSearchSchema = auditSearchShape
  .extend({ actorId: z.uuid().optional().catch(undefined) })
  .transform(dropReversedEnd)
