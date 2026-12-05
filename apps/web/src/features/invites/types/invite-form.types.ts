import type { z } from 'zod'
import type { inviteFormSchema } from '../schemas'

export type InviteFormValues = z.infer<typeof inviteFormSchema>
