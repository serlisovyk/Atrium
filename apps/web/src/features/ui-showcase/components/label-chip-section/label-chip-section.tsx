import { LabelChip } from '@atrium/ui'
import { SHOWCASE_LABEL_COLORS } from '../../constants'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function LabelChipSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Every colour">
        {SHOWCASE_LABEL_COLORS.map((color) => (
          <LabelChip key={color} name={color} color={color} />
        ))}
      </ShowcaseExample>
      <ShowcaseExample title="Long name">
        <LabelChip name={samples.longText} color="blue" />
      </ShowcaseExample>
    </>
  )
}
