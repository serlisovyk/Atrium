import { Badge } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function BadgeSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="A number and a word">
        <Badge>3</Badge>
        <Badge>99+</Badge>
        <Badge>{samples.options[1]}</Badge>
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <Badge>{samples.longText}</Badge>
      </ShowcaseExample>
    </>
  )
}
