import { Circle, CircleCheck, ClockAlert, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from './cn'
import { CELL_EDGES, columnWidth } from './layout'
import type { Choice, ColumnKind, Detail, GridColumn, GridSize, Tone } from './types'
import { countTagsThatFit, fitNumber, formatValue, initials, isNumber, readValue } from './values'

const DOT: Record<Tone, string> = {
  neutral: 'bg-dg-status-neutral-dot-1',
  info: 'bg-dg-status-info-dot-1',
  success: 'bg-dg-status-success-dot-1',
  warning: 'bg-dg-status-warning-dot-1',
  error: 'bg-dg-status-error-dot-1',
}

const LABEL: Record<Tone, string> = {
  neutral: 'bg-dg-tag-surface-1 text-dg-text-neutral-2',
  info: 'bg-dg-status-info-surface-1 text-dg-status-info-text-1',
  success: 'bg-dg-status-success-surface-1 text-dg-status-success-text-1',
  warning: 'bg-dg-status-warning-surface-1 text-dg-status-warning-text-1',
  error: 'bg-dg-status-error-surface-1 text-dg-status-error-text-1',
}

const DETAIL: Record<NonNullable<Detail['tone']>, string> = {
  neutral: 'text-dg-text-neutral-2',
  success: 'text-dg-status-success-text-1',
  warning: 'text-dg-status-warning-text-1',
  error: 'text-dg-action-destructive-text-rest',
}

/** One line that is cut off when it does not fit. The full text shows when people point at it. */
function Line({ className, children }: { className?: string; children: ReactNode }) {
  return (
    // Arabic and Hebrew start on the right, so "auto" makes sure the end is cut off and not the start.
    <span data-full-text dir="auto" className={cn('block truncate', className)}>
      {children}
    </span>
  )
}

/** A number that is shortened when it does not fit. The full number shows when people point at it. */
export function Numeral<T>({ column, value, room }: { column: ColumnKind<T>; value: unknown; room: number }) {
  const { text, full } = isNumber(column)
    ? fitNumber(column, Number(value), room)
    : { text: formatValue(column, value), full: undefined }
  if (!full) return text
  return (
    <span data-more={full}>
      <span aria-hidden>{text}</span>
      <span className="sr-only">{full}</span>
    </span>
  )
}

function changeTone(value: unknown): Detail['tone'] {
  const change = Number(value)
  return change > 0 ? 'success' : change < 0 ? 'error' : 'neutral'
}

/** Red for money below zero, and red or green for a change. */
function toneOfNumber<T>(column: ColumnKind<T>, value: unknown) {
  if (column.kind === 'change') return DETAIL[changeTone(value) ?? 'neutral']
  return isNumber(column) && Number(value) < 0 ? 'text-dg-action-destructive-text-rest' : undefined
}

function Track({ value, className }: { value: number; className: string }) {
  const width = Math.min(100, Math.max(0, value))
  return (
    <span aria-hidden className={cn('block h-1 shrink-0 overflow-hidden rounded-xs bg-dg-data-track-1', className)}>
      <span className="block h-full rounded-xs bg-dg-data-fill-1" style={{ width: `${width}%` }} />
    </span>
  )
}

function Avatar({ name, large }: { name: string; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-dg-avatar-surface-1 font-medium',
        large ? 'size-8 text-xs/4' : 'size-6 text-[10px]/3',
      )}
    >
      {initials(name)}
    </span>
  )
}

function CompactCell<T>({ column, row, value, room }: LookProps<T>) {
  if (value === undefined) return null
  if (isNumber(column)) return <Numeral column={column} value={value} room={room} />
  const text = formatValue(column, value)
  if (column.kind === 'date' && column.isLate?.(row)) {
    return (
      <span className="flex items-center gap-1.5 text-dg-action-destructive-text-rest">
        <span className="truncate">{text}</span>
        <ClockAlert aria-label="Late" role="img" className="size-3.5 shrink-0" />
      </span>
    )
  }
  if (column.kind === 'yesNo' && column.needsAttention?.(row)) {
    return (
      <span className="flex items-center gap-1.5 text-dg-status-warning-text-1">
        {text}
        <TriangleAlert
          aria-label="Needs attention"
          role="img"
          className="size-3.5 shrink-0 text-dg-status-warning-icon-1"
        />
      </span>
    )
  }
  const strong = column.kind === 'choice' && column.choices.find((choice) => choice.value === value)?.strong
  const quiet = column.kind === 'text' && column.look === 'quiet'
  return <Line className={cn(strong && 'font-semibold', quiet && 'text-dg-text-neutral-2')}>{text}</Line>
}

function ChoiceWithDot({ choice }: { choice: Choice }) {
  return (
    <span className="flex items-center gap-1.5">
      {choice.icon ?? (
        <span aria-hidden className={cn('mr-0.5 size-2 shrink-0 rounded-full', DOT[choice.tone ?? 'neutral'])} />
      )}
      <Line className={cn(choice.strong && 'font-medium')}>{choice.value}</Line>
    </span>
  )
}

function StandardCell<T>({ column, row, value, room }: LookProps<T>) {
  if (value === undefined) {
    return (
      <span className="block text-dg-text-neutral-2">
        <span aria-hidden>–</span>
        <span className="sr-only">Empty</span>
      </span>
    )
  }
  const text = formatValue(column, value)
  switch (column.kind) {
    case 'text':
      return (
        <Line
          className={cn(column.look === 'strong' && 'font-medium', column.look === 'quiet' && 'text-dg-text-neutral-2')}
        >
          {text}
        </Line>
      )
    case 'money':
    case 'number':
    case 'change':
      return (
        <span className={toneOfNumber(column, value)}>
          <Numeral column={column} value={value} room={room} />
        </span>
      )
    case 'progress':
      return (
        <span className="flex items-center gap-2">
          <Track value={Number(value)} className="w-8" />
          <span className="flex-1">{text}</span>
        </span>
      )
    case 'date':
      return column.isLate?.(row) ? (
        <CompactCell column={column} row={row} paired={[]} value={value} room={room} />
      ) : (
        <Line>{text}</Line>
      )
    case 'person':
      return (
        <span className="flex items-center gap-2">
          <Avatar name={text} />
          <Line>{text}</Line>
        </span>
      )
    case 'choice':
      return <ChoiceWithDot choice={column.choices.find((choice) => choice.value === value) ?? { value: text }} />
    case 'tags': {
      const tags = value as string[]
      const fits = countTagsThatFit(tags, column.width)
      const rest = tags.slice(fits)
      const look =
        'rounded-md border border-dg-tag-border-1 px-[7px] py-0.5 text-xs/4 whitespace-nowrap text-dg-text-neutral-2'
      return (
        <span className="flex items-center gap-1" data-more={rest.length ? tags.join(', ') : undefined}>
          {tags.slice(0, fits).map((tag) => (
            // Only a tag that is too long on its own gives way.
            <span
              key={tag}
              data-full-text
              dir="auto"
              className={cn(look, fits === 1 ? 'min-w-0 truncate' : 'shrink-0')}
            >
              {tag}
            </span>
          ))}
          {rest.length > 0 && (
            <span className={cn(look, 'shrink-0')}>
              <span aria-hidden>+{rest.length}</span>
              <span className="sr-only">{rest.join(', ')}</span>
            </span>
          )}
        </span>
      )
    }
    case 'yesNo': {
      const attention = column.needsAttention?.(row)
      const Icon = attention ? TriangleAlert : value ? CircleCheck : Circle
      return (
        <Icon
          role="img"
          aria-label={attention ? `${text}, needs attention` : text}
          className={cn(
            'size-4',
            attention
              ? 'text-dg-status-warning-icon-1'
              : value
                ? 'text-dg-status-success-icon-1'
                : 'text-dg-action-secondary-text-inactive',
          )}
        />
      )
    }
  }
}

function RoomyCell<T>({ column, row, value, paired, room }: LookProps<T>) {
  const second = <SecondLine column={column} row={row} paired={paired} />
  if (value === undefined) {
    return (
      <>
        <span className="block text-dg-text-neutral-2">{column.emptyText ?? 'Not set'}</span>
        {second}
      </>
    )
  }
  const text = formatValue(column, value)
  switch (column.kind) {
    case 'person':
      return (
        <span className="flex items-center gap-2">
          <Avatar name={text} large />
          <Line>{text}</Line>
        </span>
      )
    case 'choice': {
      const choice = column.choices.find((one) => one.value === value)
      if (!choice?.tone) return <Line>{text}</Line>
      return (
        <span
          data-full-text
          dir="auto"
          className={cn(
            'inline-block max-w-full truncate rounded-full px-2 py-[3px] align-middle text-xs/4 font-medium',
            LABEL[choice.tone],
          )}
        >
          {text}
        </span>
      )
    }
    case 'tags':
      return (
        <span className="flex flex-wrap gap-1 py-1">
          {(value as string[]).map((tag) => (
            <span
              key={tag}
              data-full-text
              dir="auto"
              className="max-w-full truncate rounded-md bg-dg-tag-surface-1 px-2 py-[3px] text-xs/4 text-dg-text-neutral-2"
            >
              {tag}
            </span>
          ))}
        </span>
      )
    case 'progress':
      return (
        <span className="flex max-w-[120px] flex-col gap-1">
          <span>{text}</span>
          <Track value={Number(value)} className="w-full" />
        </span>
      )
    case 'yesNo':
      return <StandardCell column={column} row={row} paired={[]} value={value} room={room} />
    default: {
      const strong = column.kind === 'money' || (column.kind === 'text' && column.look === 'strong')
      return (
        <>
          <span
            dir="auto"
            className={cn('block text-pretty break-words', strong && 'font-medium', toneOfNumber(column, value))}
          >
            {isNumber(column) ? <Numeral column={column} value={value} room={room} /> : text}
          </span>
          {second}
        </>
      )
    }
  }
}

/** The kinds that already fill a cell in Roomy have no room for a second line. */
const HAS_NO_SECOND_LINE = new Set(['person', 'choice', 'tags', 'progress', 'yesNo'])

function SecondLine<T>({ column, row, paired }: CellProps<T>) {
  const detail = HAS_NO_SECOND_LINE.has(column.kind) ? undefined : readDetail(column, row, paired)
  return detail ? <Line className={cn('text-xs/4', DETAIL[detail.tone ?? 'neutral'])}>{detail.text}</Line> : null
}

/** The second line in Roomy: the paired columns, or whatever the column says itself. */
function readDetail<T>(column: GridColumn<T>, row: T, paired: GridColumn<T>[]): Detail | undefined {
  if (column.roomy?.detail) return column.roomy.detail(row)
  const parts = paired.map((one) => ({ one, value: readValue(one, row) })).filter((part) => part.value !== undefined)
  if (parts.length === 0) return undefined
  const only = parts.length === 1 ? parts[0] : undefined
  return {
    text: parts.map((part) => formatValue(part.one, part.value)).join(', '),
    tone: only?.one.kind === 'change' ? changeTone(only.value) : 'neutral',
  }
}

type CellProps<T> = {
  column: GridColumn<T>
  row: T
  /** The columns that share this cell in Roomy. */
  paired: GridColumn<T>[]
}

type LookProps<T> = CellProps<T> & {
  value: unknown
  /** How many pixels a value has before it no longer fits. */
  room: number
}

export function GridCell<T>({ size, ...props }: CellProps<T> & { size: GridSize }) {
  const look = {
    ...props,
    value: readValue(props.column, props.row),
    room: columnWidth(props.column, size) - CELL_EDGES,
  }
  if (size === 'compact') return <CompactCell {...look} />
  if (size === 'roomy') return <RoomyCell {...look} />
  return <StandardCell {...look} />
}
