import { emailSchema } from '@atrium/shared'
import { projectToolSchema } from '../projects.schema'

export const projectGuestToolSchema = projectToolSchema.extend({
  email: emailSchema.describe(
    'The email of the guest, a member of the workspace with the role guest.',
  ),
})
