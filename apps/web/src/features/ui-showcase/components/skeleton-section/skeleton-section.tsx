import { Skeleton, SkeletonList } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function SkeletonSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Shapes">
        <Skeleton shape="line" />
        <Skeleton shape="circle" />
        <Skeleton shape="block" />
      </ShowcaseExample>
      <ShowcaseExample title="A column list of lines">
        <SkeletonList label={samples.title} count={3}>
          <Skeleton />
        </SkeletonList>
      </ShowcaseExample>
      <ShowcaseExample title="A row list of circles">
        <SkeletonList label={samples.title} count={5} direction="row">
          <Skeleton shape="circle" />
        </SkeletonList>
      </ShowcaseExample>
    </>
  )
}
