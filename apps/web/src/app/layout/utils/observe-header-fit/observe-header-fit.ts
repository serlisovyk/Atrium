import { fitHeader } from '../fit-header'

export function observeHeaderFit(header: HTMLElement) {
  const refit = () => fitHeader(header)

  const content = new MutationObserver(refit)

  const box =
    typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(refit)

  content.observe(header, { childList: true, characterData: true, subtree: true })
  box?.observe(header)

  if ('fonts' in document) document.fonts.addEventListener('loadingdone', refit)

  refit()

  return () => {
    content.disconnect()
    box?.disconnect()

    if ('fonts' in document) document.fonts.removeEventListener('loadingdone', refit)
  }
}
