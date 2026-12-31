import { useState } from 'react'

// Some browsers block saving, for example in private windows. The grid then simply forgets.
function read(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function save(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Nothing to do: the choice still works, it is just not remembered.
  }
}

/** Something people choose from a list. With a key, each person finds the same choice next time. */
export function useRemembered<Value extends string | number>(start: Value, choices: readonly Value[], key?: string) {
  const [value, setValue] = useState(() => {
    const saved = key ? read(key) : null
    return choices.find((choice) => String(choice) === saved) ?? start
  })
  const change = (next: Value) => {
    setValue(next)
    if (key) save(key, String(next))
  }
  return [value, change] as const
}
