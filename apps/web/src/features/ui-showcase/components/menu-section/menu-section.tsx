import { useState } from 'react'
import { Menu, MenuGroup, MenuItem, MenuItemRadio } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function MenuSection() {
  const samples = useShowcaseSamples()

  const [picked, setPicked] = useState('')
  const [checked, setChecked] = useState(0)

  return (
    <>
      <ShowcaseExample title="Items, the arrows and Escape work">
        <Menu label={samples.title} trigger={samples.title}>
          {samples.people.map((person) => (
            <MenuItem key={person} onSelect={() => setPicked(person)}>
              {person}
            </MenuItem>
          ))}
        </Menu>
        <p>Picked: {picked || '—'}</p>
      </ShowcaseExample>
      <ShowcaseExample title="Radio items">
        <Menu label={samples.title} trigger={samples.options[checked]}>
          {samples.options.map((option, index) => (
            <MenuItemRadio
              key={option}
              isChecked={checked === index}
              onSelect={() => setChecked(index)}
            >
              {option}
            </MenuItemRadio>
          ))}
        </Menu>
      </ShowcaseExample>
      <ShowcaseExample title="Grouped items">
        <Menu label={samples.title} trigger={samples.title}>
          <MenuGroup label={samples.title}>
            {samples.options.map((option, index) => (
              <MenuItemRadio
                key={option}
                isChecked={checked === index}
                onSelect={() => setChecked(index)}
              >
                {option}
              </MenuItemRadio>
            ))}
          </MenuGroup>
          <MenuItem onSelect={() => setPicked(samples.longText)}>
            {samples.longText}
          </MenuItem>
        </Menu>
      </ShowcaseExample>
      <ShowcaseExample title="Long items">
        <Menu label={samples.title} trigger={samples.title}>
          <MenuItem onSelect={() => undefined}>{samples.longText}</MenuItem>
          <MenuItem onSelect={() => undefined}>{samples.longWord}</MenuItem>
        </Menu>
      </ShowcaseExample>
    </>
  )
}
