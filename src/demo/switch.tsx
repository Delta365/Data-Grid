type SwitchProps<Value extends string> = {
  name: string
  value: Value
  options: { value: Value; label: string }[]
  onChange: (value: Value) => void
}

/** A small row of choices for the controls above the grid. */
export function Switch<Value extends string>({ name, value, options, onChange }: SwitchProps<Value>) {
  return (
    <fieldset className="flex flex-wrap items-center gap-0.5 rounded-[10px] bg-dg-action-secondary-surface-rest p-0.5">
      <legend className="sr-only">{name}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex h-8 cursor-pointer items-center rounded-lg px-2.5 font-medium whitespace-nowrap text-dg-text-neutral-2 outline-dg-border-focus-1 select-none has-checked:bg-dg-surface-solid-3 has-checked:text-dg-text-neutral-1 has-focus-visible:outline-2"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}
