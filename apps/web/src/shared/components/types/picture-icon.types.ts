import type { ComponentProps } from 'react'
import type { Avatar } from '@atrium/ui'

export type PictureIconProps = Pick<
  ComponentProps<typeof Avatar>,
  'id' | 'name' | 'src' | 'size'
>
