import { useState } from 'react'
import { CheckboxGrid } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

const ROWS = [
  { value: 'tasks', label: 'Tasks' },
  { value: 'projects', label: 'Projects' },
  { value: 'members', label: 'Members' },
]

const COLUMNS = [
  { value: 'read', label: 'Read' },
  { value: 'write', label: 'Write' },
]

export function CheckboxGridSection() {
  const samples = useShowcaseSamples()

  const [value, setValue] = useState<string[]>(['tasks:read'])

  return (
    <>
      <ShowcaseExample title="Default, Space toggles a cell">
        <CheckboxGrid
          label={samples.title}
          rows={ROWS}
          columns={COLUMNS}
          value={value}
          onChange={setValue}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With a hint and an action">
        <CheckboxGrid
          label={samples.title}
          rows={ROWS}
          columns={COLUMNS}
          value={['tasks:read', 'tasks:write']}
          hint={samples.description}
          action={<button type="button">All</button>}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <CheckboxGrid
          label={samples.title}
          rows={ROWS}
          columns={COLUMNS}
          value={[]}
          error={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <CheckboxGrid
          label={samples.title}
          rows={ROWS}
          columns={COLUMNS}
          value={['projects:write']}
          isDisabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long texts">
        <CheckboxGrid
          label={samples.longText}
          rows={[{ value: 'long', label: samples.longText }]}
          columns={COLUMNS}
          value={[]}
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
