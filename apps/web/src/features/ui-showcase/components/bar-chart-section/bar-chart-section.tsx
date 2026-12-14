import { BarChart } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function BarChartSection() {
  const samples = useShowcaseSamples()

  const common = {
    label: samples.title,
    labels: samples.days,
    xAxisLabel: samples.dayAxis,
    yAxisLabel: samples.countAxis,
  }

  return (
    <>
      <ShowcaseExample title="One series and a reference line">
        <BarChart
          {...common}
          series={[
            {
              name: samples.options[0] ?? '',
              tone: 'primary',
              values: [3, 5, 2, 8, 6, 1, 4],
            },
          ]}
          reference={{ name: samples.options[3] ?? '', value: 5 }}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Two series with a gap">
        <BarChart
          {...common}
          series={[
            {
              name: samples.options[0] ?? '',
              tone: 'primary',
              values: [3, 5, null, 8, 6, 1, 4],
            },
            {
              name: samples.options[1] ?? '',
              tone: 'secondary',
              values: [2, 4, 6, 3, null, 2, 5],
            },
          ]}
        />
      </ShowcaseExample>
      <ShowcaseExample title="No data">
        <BarChart
          {...common}
          series={[
            {
              name: samples.options[0] ?? '',
              tone: 'primary',
              values: [0, 0, 0, 0, 0, 0, 0],
            },
          ]}
        />
      </ShowcaseExample>
    </>
  )
}
