import { useState } from 'react'
import { Bell } from 'lucide-react'
import { Switch } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function SwitchSection() {
  const samples = useShowcaseSamples()

  const [isChecked, setIsChecked] = useState(false)

  return (
    <>
      <ShowcaseExample title="Default, Space toggles it">
        <Switch
          label={samples.title}
          isChecked={isChecked}
          onChange={setIsChecked}
        />
      </ShowcaseExample>
      <ShowcaseExample title="On, with a description">
        <Switch
          label={samples.title}
          description={samples.description}
          isChecked
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an icon and a description">
        <Switch
          icon={Bell}
          label={samples.title}
          description={samples.description}
          isChecked={false}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <Switch
          label={samples.title}
          isChecked
          isDisabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long texts">
        <Switch
          label={samples.longText}
          description={samples.longText}
          isChecked={false}
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
