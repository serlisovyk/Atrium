import { useTranslation } from 'react-i18next'
import { PasswordField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function PasswordFieldSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const toggle = {
    showLabel: t('forms.showPassword'),
    hideLabel: t('forms.hidePassword'),
  }

  return (
    <>
      <ShowcaseExample title="Default, the toggle works">
        <PasswordField
          label={samples.title}
          defaultValue="correct horse"
          {...toggle}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <PasswordField
          label={samples.title}
          hint={samples.description}
          {...toggle}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <PasswordField
          label={samples.title}
          error={samples.description}
          defaultValue="short"
          {...toggle}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <PasswordField
          label={samples.title}
          defaultValue="correct horse"
          disabled
          {...toggle}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long label">
        <PasswordField label={samples.longText} {...toggle} />
      </ShowcaseExample>
    </>
  )
}
