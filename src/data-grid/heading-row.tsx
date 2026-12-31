import { cn } from './cn'
import { GridHeading } from './grid-heading'
import type { GridLayout } from './layout'
import { TickBox } from './tick-box'
import type { GridSize, GridTheme, StartingOrder } from './types'

type HeadingRowProps<T> = {
  layout: GridLayout<T>
  size: GridSize
  theme: GridTheme
  order?: StartingOrder
  start?: StartingOrder
  onOrderChange: (order: StartingOrder | undefined) => void
  /** The box that ticks every row. Left out while there are no rows to tick. */
  tickAll?: Parameters<typeof TickBox>[0]
}

export function HeadingRow<T>({ layout, size, theme, order, start, onOrderChange, tickAll }: HeadingRowProps<T>) {
  const { columns, tick } = layout
  return (
    <thead className="sticky top-0 z-3">
      <tr aria-rowindex={1}>
        {tick && (
          <th
            scope="col"
            style={{ width: tick.width, left: tick.keptAt }}
            className={cn(
              'relative h-(--dg-heading) border-b border-dg-border-neutral-1 p-0',
              size === 'compact' ? 'border-r bg-dg-surface-solid-2' : 'bg-dg-surface-solid-3',
              tick.keptAt !== undefined && 'sticky z-10',
            )}
          >
            {tickAll ? <TickBox {...tickAll} /> : <span className="sr-only">Select</span>}
          </th>
        )}
        {columns.map((placed, index) => (
          <GridHeading
            key={placed.column.id}
            placed={placed}
            size={size}
            theme={theme}
            isLast={index === columns.length - 1}
            order={order}
            start={start}
            onOrderChange={onOrderChange}
          />
        ))}
      </tr>
    </thead>
  )
}
