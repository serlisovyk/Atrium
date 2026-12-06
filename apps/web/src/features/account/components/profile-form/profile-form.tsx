import { Form } from '@shared/forms'
import { PROFILE_FIELDS } from '../../constants'
import { useUpdateAccountMutation } from '../../hooks'
import { profileSchema } from '../../schemas'
import type { ProfileFormProps } from '../../types'

export function ProfileForm({ name }: ProfileFormProps) {
  const { mutateAsync } = useUpdateAccountMutation()

  return (
    <Form
      schema={profileSchema}
      defaultValues={{ name }}
      fields={PROFILE_FIELDS}
      submitLabel="account.profile.submit"
      onSubmit={mutateAsync}
    />
  )
}
