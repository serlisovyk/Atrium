import { useId, useState } from 'react'
import type { PasswordFieldProps } from '../../types'
import { Button } from '../button'
import { TextField } from '../text-field'
import styles from './password-field.module.css'

export function PasswordField(props: PasswordFieldProps) {
  const { showLabel, hideLabel, id, ...rest } = props

  const generatedId = useId()

  const inputId = id ?? generatedId

  const [isVisible, setIsVisible] = useState(false)

  const toggleLabel = isVisible ? hideLabel : showLabel

  return (
    <TextField
      {...rest}
      id={inputId}
      type={isVisible ? 'text' : 'password'}
      action={
        <Button
          variant="ghost"
          className={styles.toggle}
          aria-controls={inputId}
          onClick={() => setIsVisible(!isVisible)}
        >
          {toggleLabel}
        </Button>
      }
    />
  )
}
