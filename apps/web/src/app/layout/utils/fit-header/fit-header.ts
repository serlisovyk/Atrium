import { HEADER_FIT_ATTRIBUTE, HEADER_FIT_STEPS } from '../../constants'

export function fitHeader(header: HTMLElement) {
  const steps: string[] = []

  header.removeAttribute(HEADER_FIT_ATTRIBUTE)

  for (const step of HEADER_FIT_STEPS) {
    if (header.scrollWidth <= header.clientWidth) return

    steps.push(step)
    header.setAttribute(HEADER_FIT_ATTRIBUTE, steps.join(' '))
  }
}
