import type { ColumnKind, GridColumn, GridSize } from './types'

/** The value of a cell. Anything empty becomes undefined, so there is one kind of empty. */
export function readValue<T>(column: GridColumn<T>, row: T): unknown {
  const value = column.value ? column.value(row) : (row as Record<string, unknown>)[column.id]
  if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) return undefined
  if (typeof value === 'number' && Number.isNaN(value)) return undefined
  return value
}

/** A number of rows, such as 10,000. */
export const writeCount = (count: number) => count.toLocaleString('en-US')

const MINUS = '\u2212'
const withMinus = (text: string) => text.replace('-', MINUS)

// Making a formatter is slow and using one is fast, so each one is made once.
const numberFormats = new Map<string, Intl.NumberFormat>()
function formatNumber(value: number, options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options)
  let format = numberFormats.get(key)
  if (!format) numberFormats.set(key, (format = new Intl.NumberFormat('en-US', options)))
  return withMinus(format.format(value))
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatMoney(value: number, currency: string) {
  const digits = Number.isInteger(value) ? 0 : 2
  return formatNumber(value, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatChange(value: number) {
  return `${value > 0 ? '+' : ''}${formatNumber(value, { maximumFractionDigits: 1 })}%`
}

/** Dates are written as 2027-01-14, without a time, so they are the same day everywhere. */
export function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : dayFormat.format(date)
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** A value in words, the same as people read it in the table. */
export function formatValue<T>(column: ColumnKind<T>, value: unknown): string {
  if (value === undefined) return ''
  switch (column.kind) {
    case 'number':
      return formatNumber(Number(value), column.format ?? {})
    case 'money':
      return formatMoney(Number(value), column.currency)
    case 'change':
      return formatChange(Number(value))
    case 'progress':
      return `${formatNumber(Number(value), { maximumFractionDigits: 0 })}%`
    case 'date':
      return formatDate(String(value))
    case 'tags':
      return (value as string[]).join(', ')
    case 'yesNo':
      return value ? 'Yes' : 'No'
    default:
      return String(value)
  }
}

type NumberKind<T> = Extract<ColumnKind<T>, { kind: 'number' | 'money' | 'change' }>

export function isNumber<T>(column: ColumnKind<T>): column is NumberKind<T> {
  return column.kind === 'number' || column.kind === 'money' || column.kind === 'change'
}

function shorten<T>(column: NumberKind<T>, value: number) {
  const short = { notation: 'compact', maximumFractionDigits: 2 } as const
  switch (column.kind) {
    case 'number':
      return formatNumber(value, { ...column.format, minimumFractionDigits: 0, ...short })
    case 'money':
      return formatNumber(value, { style: 'currency', currency: column.currency, minimumFractionDigits: 0, ...short })
    case 'change':
      return `${value > 0 ? '+' : ''}${formatNumber(value, { ...short, maximumFractionDigits: 1 })}%`
  }
}

/** Roughly how wide a number is on screen, so nothing has to be measured. Dots and commas are narrow. */
function numberWidth(text: string) {
  return [...text].reduce((sum, letter) => sum + (letter === '.' || letter === ',' ? 4.2 : letter === '%' ? 12 : 9), 0)
}

/**
 * A number cut off in the middle looks like a smaller number. So one that does
 * not fit is shortened as a whole, such as $1.28B, and the full number is kept.
 */
export function fitNumber<T>(column: NumberKind<T>, value: number, room: number): { text: string; full?: string } {
  const full = formatValue(column, value)
  return numberWidth(full) <= room ? { text: full } : { text: shorten(column, value), full }
}

/** Numbers sit on the right. In Roomy, progress is a wide bar that starts on the left. */
export function isRightAligned<T>(column: ColumnKind<T>, size: GridSize) {
  return isNumber(column) || (column.kind === 'progress' && size !== 'roomy')
}

/** Numbers and dates get digits of equal width, so they line up under each other. Text does not: it would stretch the hyphens. */
export function hasDigits<T>(column: ColumnKind<T>) {
  return isNumber(column) || column.kind === 'progress' || column.kind === 'date'
}

/**
 * How many tags fit on one line. The rest are counted, as in "+3".
 * It works from the average width of a letter, so nothing has to be measured on screen.
 */
export function countTagsThatFit(tags: string[], columnWidth: number) {
  const LETTER = 6.3
  const EDGES = 18
  const GAP = 4
  const COUNTER = 34
  const room = columnWidth - 24 + 6
  const widths = tags.map((tag) => tag.length * LETTER + EDGES)
  const all = widths.reduce((sum, width) => sum + width + GAP, -GAP)
  if (all <= room) return tags.length
  let used = COUNTER
  let count = 0
  for (const width of widths) {
    used += width + GAP
    if (used > room) break
    count += 1
  }
  return Math.max(1, count)
}
