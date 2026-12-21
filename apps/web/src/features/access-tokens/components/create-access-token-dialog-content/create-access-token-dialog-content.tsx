import { Form } from '@shared/forms'
import {
  ACCESS_TOKEN_DEFAULT_VALUES,
  ACCESS_TOKEN_FORM_FIELDS,
} from '../../constants'
import { useCreateAccessTokenMutation } from '../../queries'
import { accessTokenFormSchema } from '../../schemas'
import type { CreateAccessTokenDialogContentProps } from '../../types'
import { toAccessTokenRequest } from '../../utils'
import { AccessTokenSecret } from '../access-token-secret'

export function CreateAccessTokenDialogContent({
  onClose,
}: CreateAccessTokenDialogContentProps) {
  const { createAccessToken, createdToken } = useCreateAccessTokenMutation()

  if (createdToken) {
    return <AccessTokenSecret token={createdToken} onDone={onClose} />
  }

  return (
    <Form
      schema={accessTokenFormSchema}
      defaultValues={ACCESS_TOKEN_DEFAULT_VALUES}
      fields={ACCESS_TOKEN_FORM_FIELDS}
      submitLabel="accessTokens.create.submit"
      onSubmit={(values) => createAccessToken(toAccessTokenRequest(values))}
    />
  )
}
