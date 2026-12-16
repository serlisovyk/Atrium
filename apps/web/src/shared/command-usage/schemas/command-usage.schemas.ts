import { z } from 'zod'
import { parseJson } from '@shared/utils/parse-json'

export const commandUsageSchema = z
  .string()
  .transform(parseJson)
  .pipe(z.record(z.string(), z.number().int().positive()))
