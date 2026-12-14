import { z } from 'zod'

export const searchParamTextSchema = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
