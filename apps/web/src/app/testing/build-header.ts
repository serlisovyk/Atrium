export function buildHeader(room: number, widths: number[]) {
  const header = document.createElement('header')

  Object.defineProperties(header, {
    clientWidth: { get: () => room },
    scrollWidth: {
      get: () => {
        const taken = header.getAttribute('data-fit')?.split(' ').length ?? 0

        return widths[Math.min(taken, widths.length - 1)]
      },
    },
  })

  return header
}
