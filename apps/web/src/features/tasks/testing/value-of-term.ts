import type { BoundFunctions, queries } from '@testing-library/react'

export function valueOfTerm(section: BoundFunctions<typeof queries>, label: string) {
  const terms = section.getAllByRole('term')

  const index = terms.findIndex(({ textContent }) => textContent === label)

  return section.getAllByRole('definition')[index]?.textContent
}
