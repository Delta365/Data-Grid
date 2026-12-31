import { ArrowDown, ArrowUp } from 'lucide-react'
import { Tooltip } from 'radix-ui'
import { memo, useRef, useState } from 'react'
import { cn } from './cn'
import type { PlacedColumn } from './layout'
import { describeClick, nextOrder } from './sorting'
import type { GridSize, GridTheme, StartingOrder } from './types'
import { isRightAligned } from './values'

type GridHeadingProps<T> = {
  placed: PlacedColumn<T>
  size: GridSize
  theme: GridTheme
  isLast: boolean
  order?: StartingOrder
  start?: StartingOrder
  onOrderChange: (order: StartingOrder | undefined) => void
}

function GridHeadingInner<T>({ placed, size, theme, isLast, order, start, onOrderChange }: GridHeadingProps<T>) {
  const { column, keptAt, isKeptEdge } = placed
  const direction = order?.column === column.id ? order.direction : undefined
  const isRight = isRightAligned(column) && !(size === 'roomy' && column.kind === 'progress')
  const canSort = column.sortable !== false
  const next = nextOrder(column.id, order, start)
  const tip = describeClick(column, next, order, start)
  const nameRef = useRef<HTMLSpanElement>(null)
  const [isCut, setIsCut] = useState(false)
  const Arrow = direction === 'desc' ? ArrowDown : ArrowUp

  const name = (
    <>
      <span ref={nameRef} className="truncate">
        {column.header}
      </span>
      {direction && <Arrow aria-hidden className="size-3.5 shrink-0" />}
    </>
  )
  const look = cn(
    'flex size-full items-center gap-1 px-3 text-left font-medium',
    isRight && 'flex-row-reverse text-right',
    direction ? 'text-dg-text-neutral-1' : 'text-dg-text-neutral-2',
  )

  return (
    <th
      scope="col"
      data-column={column.id}
      data-kept-edge={isKeptEdge || undefined}
      aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined}
      // The last column takes whatever is left, so the table always fills the grid exactly.
      style={{ width: isLast ? undefined : placed.width, left: keptAt }}
      className={cn(
        'relative h-(--dg-heading) border-b border-dg-border-neutral-1 p-0',
        size === 'compact' ? 'bg-dg-surface-solid-2 not-last:border-r' : 'bg-dg-surface-solid-3',
        keptAt !== undefined && 'sticky z-10',
      )}
    >
      {canSort ? (
        <Tooltip.Root
          onOpenChange={() => setIsCut((nameRef.current?.scrollWidth ?? 0) > (nameRef.current?.clientWidth ?? 0))}
        >
          <Tooltip.Trigger asChild>
            <button
              type="button"
              onClick={() => onOrderChange(next)}
              className={cn(
                look,
                'cursor-pointer outline-dg-border-focus-1 hover:bg-dg-action-item-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2',
              )}
            >
              {name}
            </button>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              side="top"
              sideOffset={4}
              collisionPadding={8}
              data-theme={theme === 'app' ? undefined : theme}
              className="dg z-50 max-w-80 rounded-lg bg-dg-action-primary-surface-rest px-2 py-1 text-xs/4 text-dg-action-primary-text-rest"
            >
              {isCut && <span className="block font-medium break-words">{column.header}</span>}
              {tip}
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      ) : (
        <span className={look}>{name}</span>
      )}
    </th>
  )
}

export const GridHeading = memo(GridHeadingInner) as typeof GridHeadingInner
