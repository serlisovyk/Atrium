import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { SegmentedSwitch } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function SegmentedSwitchSection() {
  const samples = useShowcaseSamples()

  const [value, setValue] = useState('0')

  const options = samples.options.map((label, index) => ({
    value: String(index),
    label,
  }))

  const icons = [
    { value: 'first', label: samples.options[0] ?? '', icon: Sun },
    { value: 'second', label: samples.options[1] ?? '', icon: Moon },
  ]

  return (
    <>
      <ShowcaseExample title="Default, arrows move the choice">
        <SegmentedSwitch
          label={samples.title}
          options={options}
          value={value}
          onChange={setValue}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With icons">
        <SegmentedSwitch
          label={samples.title}
          options={icons}
          value="first"
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <SegmentedSwitch
          label={samples.title}
          options={options}
          value="1"
          isDisabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long labels">
        <SegmentedSwitch
          label={samples.title}
          options={[
            { value: 'a', label: samples.longText },
            { value: 'b', label: samples.title },
          ]}
          value="a"
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
