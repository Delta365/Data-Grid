import type { ReactNode } from 'react'

export type GridSize = 'compact' | 'standard' | 'roomy'

export type GridTheme = 'app' | 'light' | 'dark'

/** How people move through more rows than fit on the screen. */
export type LongTables = 'scroll' | 'pages'

/** Whether the rows are there, still on their way, or did not come. */
export type GridStatus = 'ready' | 'loading' | 'error'

/** The words people read when there are no rows. Anything left out uses the grid's own words. */
export type GridWords = { title?: string; text?: string }

export type GridButton = { label: string; onClick: () => void }

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'error'

export type Choice = {
  value: string
  /** The colour of the dot in Standard and of the label in Roomy. No tone means plain text. */
  tone?: Tone
  /** Shown before the word in Standard, in place of the dot. */
  icon?: ReactNode
  /** Makes the word stand out, for example Urgent. */
  strong?: boolean
}

/** What a column holds. It decides how a cell looks, how it sorts and on which side it sits. */
export type ColumnKind<T> =
  | { kind: 'text'; look?: 'plain' | 'strong' | 'quiet' }
  | { kind: 'number'; format?: Intl.NumberFormatOptions }
  | { kind: 'money'; currency: string }
  | { kind: 'change' }
  | { kind: 'progress' }
  | { kind: 'date'; isLate?: (row: T) => boolean }
  | { kind: 'person' }
  | { kind: 'choice'; choices: Choice[] }
  | { kind: 'tags' }
  | { kind: 'yesNo'; needsAttention?: (row: T) => boolean }

/** The small second line under a value in Roomy. */
export type Detail = { text: string; tone?: Exclude<Tone, 'info'> }

export type GridColumn<T> = ColumnKind<T> & {
  id: string
  header: string
  /** Where the value comes from. Left out, it is the field with the same name as the id. */
  value?: (row: T) => unknown
  width: number
  /** Whether people can sort by this column. */
  sortable?: boolean
  /** Other words for the two orders, when "A to Z" and "Z to A" do not suit the column. */
  orderWords?: [lowFirst: string, highFirst: string]
  /** Keeps the column on the left when the table slides sideways. */
  keepInView?: boolean
  /** Adds the column up in the row at the bottom. Works for numbers and money. */
  total?: 'sum'
  /** What Roomy says when there is no value, such as "No owner". */
  emptyText?: string
  /** Leaves the column out of the table. Its value can still sit under another one in Roomy. */
  hidden?: boolean
  roomy?: {
    width?: number
    /** The columns that sit under this one. They no longer get a place of their own. */
    pairs?: string[]
    /** For a second line that is not simply another column. */
    detail?: (row: T) => Detail | undefined
    hidden?: boolean
  }
}

export type SortDirection = 'asc' | 'desc'

export type StartingOrder = { column: string; direction: SortDirection }
