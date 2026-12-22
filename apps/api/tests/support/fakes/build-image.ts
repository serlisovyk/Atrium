import sharp from 'sharp'

const BACKGROUND = '#c85014'

export interface ImageRequest {
  format?: 'png' | 'jpeg' | 'webp'
  width?: number
  height?: number
}

export function createImage(request: ImageRequest = {}) {
  const { format = 'png', width = 8, height = 6 } = request

  const image = sharp({
    create: { width, height, channels: 3, background: BACKGROUND },
  })

  return image.toFormat(format).toBuffer()
}

export function createPhotoWithPlace() {
  const image = sharp({
    create: { width: 40, height: 20, channels: 3, background: BACKGROUND },
  })

  return image
    .withExif({
      IFD0: { Make: 'Atrium Camera' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '50/1 27/1 0/1' },
    })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer()
}

export async function createStripes() {
  const stripe = (background: string) =>
    sharp({ create: { width: 100, height: 100, channels: 3, background } })
      .png()
      .toBuffer()

  const middle = await stripe('#0000ff')

  return sharp({
    create: { width: 300, height: 100, channels: 3, background: '#ff0000' },
  })
    .composite([{ input: middle, left: 100, top: 0 }])
    .png()
    .toBuffer()
}
