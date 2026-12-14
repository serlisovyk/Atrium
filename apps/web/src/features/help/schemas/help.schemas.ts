import { z } from 'zod'
import { searchParamTextSchema } from '@shared/filters'
import { HELP_SEARCH_MAX_LENGTH } from '../constants'

export const helpSearchSchema = z.object({
  q: searchParamTextSchema
    .pipe(z.string().trim().min(1).max(HELP_SEARCH_MAX_LENGTH))
    .optional()
    .catch(undefined),
})
