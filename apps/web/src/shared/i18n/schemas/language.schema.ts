import { z } from 'zod'
import { LANGUAGES } from '../constants'

export const languageSchema = z.enum(LANGUAGES)
