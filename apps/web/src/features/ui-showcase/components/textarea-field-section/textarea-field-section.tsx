import { useState } from 'react'
import { Button, TextareaField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function TextareaFieldSection() {
  const samples = useShowcaseSamples()

  const [isCollapsed, setIsCollapsed] = useState(true)

  return (
    <>
      <ShowcaseExample title="Default">
        <TextareaField label={samples.title} placeholder={samples.description} />
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <TextareaField label={samples.title} hint={samples.description} />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <TextareaField
          label={samples.title}
          error={samples.description}
          defaultValue={samples.query}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <TextareaField
          label={samples.title}
          defaultValue={samples.longText}
          disabled
        />
      </ShowcaseExample>
      <ShowcaseExample title="Collapsed: the field is hidden until the action opens it">
        <TextareaField
          label={samples.title}
          defaultValue={samples.longText}
          isCollapsed={isCollapsed}
          action={
            <Button variant="ghost" onClick={() => setIsCollapsed(!isCollapsed)}>
              {isCollapsed ? 'Open' : 'Collapse'}
            </Button>
          }
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long text and a long word">
        <TextareaField
          label={samples.longText}
          defaultValue={`${samples.longText}\n${samples.longWord}`}
        />
      </ShowcaseExample>
    </>
  )
}
