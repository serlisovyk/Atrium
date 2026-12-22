import { z } from 'zod'
import { parseJson } from '@shared/utils/parse-json'

export const draftBaseSchema = z.object({
  text: z.string(),
  updatedAt: z.iso.datetime(),
})

export const draftSchema = z
  .string()
  .transform(parseJson)
  .pipe(
    z.object({
      text: z.string().min(1),
      savedAt: z.number(),
      base: draftBaseSchema.optional(),
    }),
  )
