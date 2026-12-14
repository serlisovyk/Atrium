import { useState } from 'react'
import { TextField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function TextFieldSection() {
  const samples = useShowcaseSamples()

  const [value, setValue] = useState('')

  return (
    <>
      <ShowcaseExample title="Default, typing works">
        <TextField
          label={samples.title}
          placeholder={samples.description}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <TextField label={samples.title} hint={samples.description} />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <TextField
          label={samples.title}
          error={samples.description}
          defaultValue={samples.query}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <TextField label={samples.title} defaultValue={samples.query} disabled />
      </ShowcaseExample>
      <ShowcaseExample title="Title variant">
        <TextField
          label={samples.title}
          variant="title"
          defaultValue={samples.title}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long text and a long word">
        <TextField label={samples.longText} defaultValue={samples.longWord} />
      </ShowcaseExample>
    </>
  )
}
