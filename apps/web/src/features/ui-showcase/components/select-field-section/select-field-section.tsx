import { SelectField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function SelectFieldSection() {
  const samples = useShowcaseSamples()

  const options = samples.options.map((label, index) => ({
    value: String(index),
    label,
  }))

  const longOptions = [...options, { value: 'long', label: samples.longText }]

  return (
    <>
      <ShowcaseExample title="Default">
        <SelectField label={samples.title} options={options} />
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <SelectField
          label={samples.title}
          options={options}
          hint={samples.description}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <SelectField
          label={samples.title}
          options={options}
          error={samples.description}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <SelectField label={samples.title} options={options} disabled />
      </ShowcaseExample>
      <ShowcaseExample title="Empty">
        <SelectField label={samples.title} options={[]} />
      </ShowcaseExample>
      <ShowcaseExample title="A long option">
        <SelectField
          label={samples.title}
          options={longOptions}
          defaultValue="long"
        />
      </ShowcaseExample>
    </>
  )
}
