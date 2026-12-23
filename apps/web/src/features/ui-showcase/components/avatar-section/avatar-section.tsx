import { Avatar } from '@atrium/ui'
import { SHOWCASE_AVATAR_IMAGE, SHOWCASE_BROKEN_IMAGE } from '../../constants'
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
      <ShowcaseExample title="A person who is gone">
        <Avatar id="gone-small" name={samples.longText} size="sm" isAnonymous />
        <Avatar id="gone" name={samples.longText} isAnonymous />
        <Avatar id="gone-large" name={samples.longText} size="lg" isAnonymous />
      </ShowcaseExample>
      <ShowcaseExample title="One word, long name, an unusual start">
        <Avatar id="one" name={samples.people[0]?.split(' ')[0] ?? ''} />
        <Avatar id="long" name={samples.longText} />
        <Avatar id="symbol" name="@ada" />
      </ShowcaseExample>
      <ShowcaseExample title="With an image">
        <Avatar
          id="image"
          name={samples.people[0] ?? ''}
          src={SHOWCASE_AVATAR_IMAGE}
        />
      </ShowcaseExample>
      <ShowcaseExample title="A broken image falls back to the initials">
        <Avatar
          id="broken"
          name={samples.people[1] ?? ''}
          src={SHOWCASE_BROKEN_IMAGE}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Sizes: beside a name, in a row, in the settings">
        <Avatar id="small" name={samples.people[0] ?? ''} size="sm" />
        <Avatar id="medium" name={samples.people[0] ?? ''} />
        <Avatar id="large" name={samples.people[0] ?? ''} size="lg" />
        <Avatar
          id="large-square"
          name={samples.options[2] ?? ''}
          size="lg"
          shape="square"
          src={SHOWCASE_AVATAR_IMAGE}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Square, for a workspace or a project icon">
        <Avatar id="square" name={samples.options[1] ?? ''} shape="square" />
        <Avatar
          id="square-image"
          name={samples.options[2] ?? ''}
          shape="square"
          src={SHOWCASE_AVATAR_IMAGE}
        />
        <Avatar
          id="square-broken"
          name={samples.options[3] ?? ''}
          shape="square"
          src={SHOWCASE_BROKEN_IMAGE}
        />
      </ShowcaseExample>
    </>
  )
}
