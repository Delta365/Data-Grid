import { Check, Minus } from 'lucide-react'
import type { ChangeEvent } from 'react'

type TickBoxProps = {
  label: string
  checked: boolean
  /** Some rows are ticked, but not all. */
  mixed?: boolean
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

/** The whole cell can be clicked, so the box is easy to hit with a finger. */
export function TickBox({ label, checked, mixed = false, onChange }: TickBoxProps) {
  const Icon = mixed ? Minus : Check
  return (
    <label className="absolute inset-0 flex cursor-pointer items-center justify-center select-none">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        ref={(box) => {
          if (box) box.indeterminate = mixed
        }}
        onChange={onChange}
        className="peer size-4 cursor-pointer appearance-none rounded border border-dg-action-field-border-hover bg-dg-surface-solid-3 outline-dg-border-focus-1 checked:border-transparent checked:bg-dg-action-primary-surface-rest indeterminate:border-transparent indeterminate:bg-dg-action-primary-surface-rest focus-visible:outline-2 focus-visible:outline-offset-2"
      />
      {(checked || mixed) && (
        <Icon
          aria-hidden
          className="pointer-events-none absolute size-3 text-dg-action-primary-text-rest"
          strokeWidth={3}
        />
      )}
    </label>
  )
}
