import { useState } from 'react'
import type { GridSize } from './types'

const isSize = (value: unknown): value is GridSize => value === 'compact' || value === 'standard' || value === 'roomy'

// Some browsers block saving, for example in private windows. The grid then simply forgets.
function read(name: string): GridSize | undefined {
  try {
    const saved = window.localStorage.getItem(`data-grid:${name}:size`)
    return isSize(saved) ? saved : undefined
  } catch {
    return undefined
  }
}

function save(name: string, size: GridSize) {
  try {
    window.localStorage.setItem(`data-grid:${name}:size`, size)
  } catch {
    // Nothing to do: the size still changes, it is just not remembered.
  }
}

/** The size of the grid. With a name, each person gets the same size next time. */
export function useRememberedSize(startingSize: GridSize, name?: string) {
  const [size, setSize] = useState(() => (name ? read(name) : undefined) ?? startingSize)
  const change = (next: GridSize) => {
    setSize(next)
    if (name) save(name, next)
  }
  return [size, change] as const
}
