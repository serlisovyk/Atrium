import { z } from 'zod'
import {
  LIST_PAGE_MAX,
  LIST_PAGE_SIZE_DEFAULT,
  LIST_PAGE_SIZE_MAX,
} from '../constants'

export function createPageQuerySchema(pageSizeDefault = LIST_PAGE_SIZE_DEFAULT) {
  return z.object({
    page: z.coerce.number().int().min(1).max(LIST_PAGE_MAX).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(LIST_PAGE_SIZE_MAX)
      .default(pageSizeDefault),
  })
}

export const pageQuerySchema = createPageQuerySchema()

export const pageMetaSchema = z.object({
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
})
