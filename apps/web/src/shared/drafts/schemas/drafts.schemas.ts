import { z } from 'zod'

function parseJson(value: string, context: z.RefinementCtx): unknown {
  try {
    return JSON.parse(value)
  } catch {
    context.addIssue({ code: 'custom', message: 'Not JSON' })

    return z.NEVER
  }
}

export const draftSchema = z
  .string()
  .transform(parseJson)
  .pipe(
    z.object({
      text: z.string().min(1),
      savedAt: z.number(),
    }),
  )
