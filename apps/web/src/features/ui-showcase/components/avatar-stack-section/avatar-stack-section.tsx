import { AvatarStack } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function AvatarStackSection() {
  const samples = useShowcaseSamples()

  const users = samples.people.map((name, index) => ({
    id: `user-${index}`,
    name,
  }))

  const many = [
    ...users,
    ...users.map((user) => ({ ...user, id: `${user.id}-copy` })),
  ]

  return (
    <>
      <ShowcaseExample title="Default, a tooltip with the name on hover">
        <AvatarStack label={samples.title} users={users} />
      </ShowcaseExample>
      <ShowcaseExample title="More than the limit">
        <AvatarStack label={samples.title} users={many} limit={3} />
      </ShowcaseExample>
      <ShowcaseExample title="One person">
        <AvatarStack label={samples.title} users={users.slice(0, 1)} />
      </ShowcaseExample>
      <ShowcaseExample title="Empty: renders nothing">
        <AvatarStack label={samples.title} users={[]} />
      </ShowcaseExample>
    </>
  )
}
