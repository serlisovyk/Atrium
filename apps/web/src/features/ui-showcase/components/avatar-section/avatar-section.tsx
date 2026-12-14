import { Avatar } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function AvatarSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Colour follows the id">
        {samples.people.map((name, index) => (
          <Avatar key={name} id={`user-${index}`} name={name} />
        ))}
      </ShowcaseExample>
      <ShowcaseExample title="One word, long name, an unusual start">
        <Avatar id="one" name={samples.people[0]?.split(' ')[0] ?? ''} />
        <Avatar id="long" name={samples.longText} />
        <Avatar id="symbol" name="@ada" />
      </ShowcaseExample>
    </>
  )
}
