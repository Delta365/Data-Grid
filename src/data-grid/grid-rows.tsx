import type { Row, RowSelectionState } from '@tanstack/react-table'
import type { Virtualizer } from '@tanstack/react-virtual'
import { GridRow } from './grid-row'
import type { GridLayout } from './layout'
import type { GridSize } from './types'
import type { gridFeatures } from './use-grid-table'

type GridRowsProps<T extends object> = {
  /** The rows on this page. Only the ones in view are drawn. */
  rows: Row<typeof gridFeatures, T>[]
  virtualizer: Virtualizer<HTMLDivElement, HTMLTableRowElement>
  /** How many rows come before this page. */
  rowsBefore: number
  ticked: RowSelectionState
  size: GridSize
  layout: GridLayout<T>
}

export function GridRows<T extends object>({ rows, virtualizer, rowsBefore, ticked, size, layout }: GridRowsProps<T>) {
  const drawn = virtualizer.getVirtualItems()
  const above = drawn[0]?.start ?? 0
  const below = virtualizer.getTotalSize() - (drawn[drawn.length - 1]?.end ?? 0)
  const columnCount = layout.columns.length + (layout.tick ? 1 : 0)

  return (
    <tbody>
      {above > 0 && <Gap height={above} columnCount={columnCount} />}
      {drawn.map(({ index }) => {
        const row = rows[index]
        if (!row) return null
        return (
          <GridRow
            key={row.id}
            row={row}
            index={index}
            rowNumber={rowsBefore + index + 1}
            isTicked={ticked[row.id] === true}
            isLast={index === rows.length - 1}
            size={size}
            layout={layout}
            tickLabel={`Select ${row.id}`}
            // Only Roomy rows differ in height, so only those are measured.
            measure={size === 'roomy' ? virtualizer.measureElement : undefined}
          />
        )
      })}
      {below > 0 && <Gap height={below} columnCount={columnCount} />}
    </tbody>
  )
}

/** Stands in for the rows that are out of view, so the slider has the right length. */
function Gap({ height, columnCount }: { height: number; columnCount: number }) {
  return (
    <tr aria-hidden>
      <td colSpan={columnCount} className="p-0" style={{ height }} />
    </tr>
  )
}
