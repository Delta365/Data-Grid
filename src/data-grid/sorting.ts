import type { ColumnKind, GridColumn, SortDirection, StartingOrder } from './types'

const words = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** Puts two values in low to high order. Empty cells never get here, they always go last. */
export function compareValues<T>(column: ColumnKind<T>, a: unknown, b: unknown): number {
  switch (column.kind) {
    case 'number':
    case 'money':
    case 'change':
    case 'progress':
    case 'yesNo':
      return Number(a) - Number(b)
    case 'date':
      return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
    case 'choice': {
      const place = (value: unknown) => {
        const index = column.choices.findIndex((choice) => choice.value === value)
        return index === -1 ? column.choices.length : index
      }
      return place(a) - place(b)
    }
    case 'tags':
      return words.compare((a as string[]).join(', '), (b as string[]).join(', '))
    default:
      return words.compare(String(a), String(b))
  }
}

/** Says an order the way people would, such as "low to high" or "newest first". */
export function describeDirection<T>(column: GridColumn<T>, direction: SortDirection): string {
  const up = direction === 'asc'
  if (column.orderWords) return column.orderWords[up ? 0 : 1]
  switch (column.kind) {
    case 'number':
    case 'money':
    case 'change':
    case 'progress':
      return up ? 'low to high' : 'high to low'
    case 'date':
      return up ? 'oldest first' : 'newest first'
    case 'yesNo':
      return up ? 'No first' : 'Yes first'
    case 'choice': {
      const first = column.choices[0]?.value ?? ''
      const last = column.choices[column.choices.length - 1]?.value ?? ''
      return up ? `${first} to ${last}` : `${last} to ${first}`
    }
    default:
      return up ? 'A to Z' : 'Z to A'
  }
}

export const isSameOrder = (a?: StartingOrder, b?: StartingOrder) =>
  a?.column === b?.column && a?.direction === b?.direction

/**
 * What a click on a heading does: low to high, then high to low, then back to
 * the order the table started with. A step that would change nothing is skipped.
 */
export function nextOrder(
  column: string,
  current: StartingOrder | undefined,
  start: StartingOrder | undefined,
): StartingOrder | undefined {
  const up: StartingOrder = { column, direction: 'asc' }
  const down: StartingOrder = { column, direction: 'desc' }
  if (current?.column !== column) return up
  if (current.direction === 'asc') return down
  return isSameOrder(current, start) ? up : start
}

/** The tip on a heading: what the next click will do. */
export function describeClick<T>(
  column: GridColumn<T>,
  next: StartingOrder | undefined,
  current: StartingOrder | undefined,
  start: StartingOrder | undefined,
): string {
  if (!next || (current?.column === column.id && isSameOrder(next, start))) return 'Go back to the starting order'
  const direction = describeDirection(column, next.direction)
  if (column.kind === 'yesNo') return `Sort with ${direction}`
  const isRange = direction.includes(' to ') && !/^(low|high) to /.test(direction)
  return isRange ? `Sort from ${direction}` : `Sort ${direction}`
}
