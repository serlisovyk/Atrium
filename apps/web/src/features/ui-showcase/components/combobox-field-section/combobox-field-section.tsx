import { useState } from 'react'
import { ComboboxField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function ComboboxFieldSection() {
  const samples = useShowcaseSamples()

  const [value, setValue] = useState('')
  const [chosen, setChosen] = useState('')

  const options = samples.options.map((label, index) => ({
    value: String(index),
    label,
  }))

  return (
    <>
      <ShowcaseExample title="Default, typing filters, choosing reports below">
        <ComboboxField
          label={samples.title}
          options={options}
          value={value}
          placeholder={samples.description}
          onChange={setValue}
          onChoose={(option) => setChosen(option.label)}
        />
        <p>Chosen: {chosen || '—'}</p>
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <ComboboxField
          label={samples.title}
          options={options}
          value=""
          hint={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <ComboboxField
          label={samples.title}
          options={options}
          value={samples.query}
          error={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <ComboboxField
          label={samples.title}
          options={options}
          value={samples.query}
          disabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="A long option">
        <ComboboxField
          label={samples.title}
          options={[{ value: 'long', label: samples.longText }, ...options]}
          value=""
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
