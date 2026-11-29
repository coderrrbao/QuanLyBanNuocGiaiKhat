import { useEffect, useRef, useState, type ChangeEventHandler, type InputHTMLAttributes } from 'react'

type NumericInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  value?: string | number | null
  onChange?: ChangeEventHandler<HTMLInputElement>
}

function formatValue(value: NumericInputProps['value']) {
  return value === null || value === undefined ? '' : String(value)
}

export default function NumericInput({ value, step: _step, type: _type, onChange, onFocus, onBlur, ...props }: NumericInputProps) {
  const [draft, setDraft] = useState(() => formatValue(value))
  const focused = useRef(false)
  const lastValue = useRef(formatValue(value))

  useEffect(() => {
    const nextValue = formatValue(value)
    if (!focused.current && nextValue !== lastValue.current) setDraft(nextValue)
    lastValue.current = nextValue
  }, [value])

  return (
    <input
      {...props}
      type="number"
      step="any"
      value={draft}
      onFocus={event => {
        focused.current = true
        onFocus?.(event)
      }}
      onChange={event => {
        setDraft(event.currentTarget.value)
        onChange?.(event)
      }}
      onBlur={event => {
        focused.current = false
        onBlur?.(event)
      }}
    />
  )
}
