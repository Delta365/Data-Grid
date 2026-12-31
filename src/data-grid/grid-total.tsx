import { memo } from 'react'
import { cn } from './cn'
import { Numeral } from './grid-cell'
import { CELL_EDGES, columnWidth, type GridLayout } from './layout'
import type { GridSize } from './types'
import { isRightAligned, readValue } from './values'

type GridTotalProps<T> = {
  rows: T[]
  layout: GridLayout<T>
  size: GridSize
  label: string
}

/**
 * The row at the bottom that adds up. It needs at least one column before the
 * first total, for the label. A total may use the room of the empty cell before it.
 */
function GridTotalInner<T>({ rows, layout, size, label }: GridTotalProps<T>) {
  const { columns, tick } = layout
  const isTotal = (index: number) => columns[index]?.column.total === 'sum'
  const firstTotal = columns.findIndex((_, index) => isTotal(index))

  const cell = cn(
    'border-y border-dg-border-neutral-1 bg-dg-surface-solid-3 bg-[linear-gradient(var(--dg-surface-glass-3),var(--dg-surface-glass-3))] px-3 font-medium tabular-nums',
    size === 'compact' ? 'h-7' : 'h-9',
  )
  const lead = firstTotal > 1 ? firstTotal - 1 : firstTotal
  const rest = []
  let empty = lead < firstTotal ? 1 : 0
  for (let index = firstTotal; index < columns.length; index += 1) {
    const column = columns[index]?.column
    if (!column || !isTotal(index)) {
      if (empty) rest.push(<td key={`before-${index}`} className={cell} />)
      empty = 1
      continue
    }
    const before = empty ? columns[index - 1]?.column : undefined
    const room = columnWidth(column, size) + (before ? columnWidth(before, size) : 0) - CELL_EDGES
    const sum = rows.reduce((sumSoFar, row) => sumSoFar + Number(readValue(column, row) ?? 0), 0)
    rest.push(
      <td
        key={column.id}
        colSpan={1 + empty}
        data-total={column.id}
        className={cn(cell, isRightAligned(column, size) && 'text-right')}
      >
        <Numeral column={column} value={Math.round(sum * 100) / 100} room={room} />
      </td>,
    )
    empty = 0
  }
  if (empty) rest.push(<td key="end" className={cell} />)

  return (
    <tfoot className="sticky bottom-0 z-2">
      <tr aria-rowindex={rows.length + 2}>
        <td colSpan={lead + (tick ? 1 : 0)} className={cn(cell, 'pl-0')}>
          <span className="sticky left-4 inline-block whitespace-nowrap">{label}</span>
        </td>
        {rest}
      </tr>
    </tfoot>
  )
}

/** Adding up thousands of rows takes a moment, so it only happens when the rows change, not while scrolling. */
export const GridTotal = memo(GridTotalInner) as typeof GridTotalInner
