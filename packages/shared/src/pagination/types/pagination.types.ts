import type { z } from 'zod'
import type { pageMetaSchema, pageQuerySchema } from '@/pagination/schemas'

export type PageQuery = z.infer<typeof pageQuerySchema>

export type PageMeta = z.infer<typeof pageMetaSchema>
