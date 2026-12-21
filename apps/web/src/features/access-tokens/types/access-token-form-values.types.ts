import type { z } from 'zod'
import type { accessTokenFormSchema } from '../schemas'

export type AccessTokenFormValues = z.infer<typeof accessTokenFormSchema>
