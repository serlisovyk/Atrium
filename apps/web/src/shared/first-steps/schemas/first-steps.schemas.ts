import { z } from 'zod'
import { FIRST_STEPS_HIDDEN_VALUE } from '../constants'

export const firstStepsHiddenSchema = z.literal(FIRST_STEPS_HIDDEN_VALUE)
