import { z } from 'zod'

export function parseJson(value: string, context: z.RefinementCtx): unknown {
  try {
    return JSON.parse(value)
  } catch {
    context.addIssue({ code: 'custom', message: 'Not JSON' })

    return z.NEVER
  }
}
