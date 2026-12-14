import { ScrollTable } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function ScrollTableSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Scrolls sideways when the table is wider than the area">
        <ScrollTable label={samples.title}>
          <thead>
            <tr>
              <th scope="col">{samples.title}</th>
              <th scope="col">{samples.description}</th>
              <th scope="col">{samples.longText}</th>
            </tr>
          </thead>
          <tbody>
            {samples.people.map((person) => (
              <tr key={person}>
                <th scope="row">{person}</th>
                <td>{samples.description}</td>
                <td>{samples.longText}</td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      </ShowcaseExample>
    </>
  )
}
