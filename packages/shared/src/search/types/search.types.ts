import type { z } from 'zod'
import type {
  searchFragmentPieceSchema,
  searchProjectSchema,
  searchQuerySchema,
  searchResponseSchema,
  searchTaskSchema,
} from '@/search/schemas'

export type SearchQuery = z.infer<typeof searchQuerySchema>

export type SearchFragmentPiece = z.infer<typeof searchFragmentPieceSchema>

export type SearchTask = z.infer<typeof searchTaskSchema>

export type SearchProject = z.infer<typeof searchProjectSchema>

export type SearchResponse = z.infer<typeof searchResponseSchema>
