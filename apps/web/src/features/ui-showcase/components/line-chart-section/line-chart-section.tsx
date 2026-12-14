import { LineChart } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function LineChartSection() {
  const samples = useShowcaseSamples()

  const common = {
    label: samples.title,
    labels: samples.days,
    xAxisLabel: samples.dayAxis,
    yAxisLabel: samples.countAxis,
  }

  return (
    <>
      <ShowcaseExample title="Two series, one dashed, and a marker">
        <LineChart
          {...common}
          series={[
            {
              name: samples.options[0] ?? '',
              tone: 'primary',
              values: [8, 7, 6, 4, 3, 2, 1],
            },
            {
              name: samples.options[1] ?? '',
              tone: 'muted',
              isDashed: true,
              values: [8, 6.8, 5.6, 4.4, 3.2, 2, 0.8],
            },
          ]}
          marker={{ index: 3, label: samples.options[3] ?? '' }}
        />
      </ShowcaseExample>
      <ShowcaseExample title="A series with gaps">
        <LineChart
          {...common}
          series={[
            {
              name: samples.options[0] ?? '',
              tone: 'secondary',
              values: [2, null, 5, 4, null, null, 6],
            },
          ]}
        />
      </ShowcaseExample>
      <ShowcaseExample title="A single point">
        <LineChart
          {...common}
          labels={samples.days.slice(0, 1)}
          series={[{ name: samples.options[0] ?? '', tone: 'primary', values: [3] }]}
        />
      </ShowcaseExample>
    </>
  )
}
