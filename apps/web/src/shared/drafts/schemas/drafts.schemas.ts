import { z } from 'zod'
import { parseJson } from '@shared/utils/parse-json'

export const draftSchema = z
  .string()
  .transform(parseJson)
  .pipe(
    z.object({
      text: z.string().min(1),
      savedAt: z.number(),
    }),
  )
