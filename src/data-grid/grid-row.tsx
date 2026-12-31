import type { Row } from '@tanstack/react-table'
import { memo } from 'react'
import { cn } from './cn'
import { GridCell } from './grid-cell'
import type { GridLayout } from './layout'
import { TickBox } from './tick-box'
import type { gridFeatures } from './use-grid-table'
import type { GridSize } from './types'
import { hasDigits, isRightAligned } from './values'

type GridRowProps<T extends object> = {
  row: Row<typeof gridFeatures, T>
  /** The place in the current order, counted from 0. */
  index: number
  isTicked: boolean
  isLast: boolean
  size: GridSize
  layout: GridLayout<T>
  tickLabel: string
  measure?: (element: HTMLTableRowElement | null) => void
}

const CELL_HEIGHT: Record<GridSize, string> = {
  compact: 'h-7 px-3 py-0',
  standard: 'h-9 px-3 py-0',
  roomy: 'h-[60px] px-3 pt-3 pb-[11px]',
}

function GridRowInner<T extends object>({
  row,
  index,
  isTicked,
  isLast,
  size,
  layout,
  tickLabel,
  measure,
}: GridRowProps<T>) {
  const cell = cn(
    CELL_HEIGHT[size],
    'border-dg-border-neutral-1 align-middle',
    !isLast && 'border-b',
    size === 'compact' && 'not-last:border-r',
  )
  return (
    <tr
      ref={measure}
      data-index={index}
      data-ticked={isTicked || undefined}
      // The headings are row 1, so the first deal is row 2.
      aria-rowindex={index + 2}
      className="dg-row"
    >
      {layout.tick && (
        <td
          data-kept={layout.tick.keptAt !== undefined || undefined}
          style={{ left: layout.tick.keptAt }}
          className={cn(cell, 'relative', layout.tick.keptAt !== undefined && 'sticky z-1')}
        >
          <TickBox label={tickLabel} checked={isTicked} onChange={row.getToggleSelectedHandler()} />
        </td>
      )}
      {layout.columns.map(({ column, paired, keptAt, isKeptEdge }) => (
        <td
          key={column.id}
          data-kept={keptAt !== undefined || undefined}
          data-kept-edge={isKeptEdge || undefined}
          style={{ left: keptAt }}
          className={cn(
            cell,
            'overflow-hidden',
            hasDigits(column) && 'tabular-nums',
            isRightAligned(column) && !(size === 'roomy' && column.kind === 'progress') && 'text-right',
            keptAt !== undefined && 'sticky z-1 overflow-visible',
          )}
        >
          <GridCell column={column} paired={paired} row={row.original} size={size} />
        </td>
      ))}
    </tr>
  )
}

/** Rows only redraw when something about them changes, which keeps scrolling smooth. */
export const GridRow = memo(GridRowInner) as typeof GridRowInner
