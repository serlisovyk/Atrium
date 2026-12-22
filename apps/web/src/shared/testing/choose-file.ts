import { fireEvent } from '@testing-library/react'

export function chooseFile() {
  const input = document.querySelector('input[type="file"]')

  if (!input) throw new Error('no file input')

  const picture = new File(['abc'], 'logo.png', { type: 'image/png' })

  fireEvent.change(input, { target: { files: [picture] } })
}
