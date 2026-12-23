import { createContext } from 'react'
import type { PictureLinks } from '../../types'

export const PictureLinksContext = createContext<PictureLinks | null>(null)
