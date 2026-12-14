import { useState } from 'react'
import { DateField } from '@atrium/ui'
import { useDateFieldLabels } from '@shared/forms'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function DateFieldSection() {
  const samples = useShowcaseSamples()

  const { locale, labels, placeholder } = useDateFieldLabels()

  const [value, setValue] = useState('')

  const common = { locale, labels, placeholder }

  return (
    <>
      <ShowcaseExample title="Default, the calendar and the quick actions work">
        <DateField
          {...common}
          label={samples.title}
          value={value}
          onChange={setValue}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With a value and a hint">
        <DateField
          {...common}
          label={samples.title}
          value="2026-12-14"
          hint={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <DateField
          {...common}
          label={samples.title}
          value="2026-12-14"
          error={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <DateField
          {...common}
          label={samples.title}
          value="2026-12-14"
          disabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long label">
        <DateField
          {...common}
          label={samples.longText}
          value=""
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
