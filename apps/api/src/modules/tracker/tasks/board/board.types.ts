import type { z } from 'zod'
import type { getBoardToolSchema } from './board.schema'

export type GetBoardToolInput = z.infer<typeof getBoardToolSchema>
