import { useVirtualizer } from '@tanstack/react-virtual'
import { X } from 'lucide-react'
import { Tooltip } from 'radix-ui'
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { cn } from './cn'
import { FullTextTip } from './full-text-tip'
import { GridHeading } from './grid-heading'
import { GridRow } from './grid-row'
import { GridTotal } from './grid-total'
import { chooseKeeps, NARROW, placeColumns, ROW_HEIGHT } from './layout'
import { SizeButton } from './size-button'
import { describeDirection, isSameOrder } from './sorting'
import { TickBox } from './tick-box'
import type { GridColumn, GridSize, GridTheme, StartingOrder } from './types'
import { useGridTable } from './use-grid-table'
import { useGridWidth } from './use-grid-width'
import { useRememberedSize } from './use-remembered-size'
import { useVisibleRows } from './use-visible-rows'

export type DataGridProps<T extends object> = {
  /** The name above the table, such as "Deals". */
  name: string
  /** What the rows are called in a sentence, such as "deals". */
  rowsAreCalled?: string
  rows: T[]
  /** Keep this list outside your component, or in useMemo, so the grid does not start over on every change. */
  columns: GridColumn<T>[]
  /** Something that is different for every row and never changes. */
  rowId: (row: T) => string
  /** The size people see first. */
  startingSize?: GridSize
  /** Lets people switch size from the toolbar. */
  showSizeButton?: boolean
  /** Remembers the size each person picks, under this name. */
  rememberSizeAs?: string
  /** The order people see first. Left out, it is the order the rows come in. */
  startingOrder?: StartingOrder
  /** Says in words how the table is sorted. */
  showSortLabel?: boolean
  /** Adds a box to every row. */
  tickBoxes?: boolean
  /** Light, dark, or the same as the app. */
  theme?: GridTheme
  /** The tallest the grid may get, as any CSS size. The rows scroll inside it. */
  maxHeight?: string
  className?: string
}

const FRAME: Record<GridSize, Record<string, string>> = {
  compact: { '--dg-toolbar': '48px', '--dg-button': '32px', '--dg-heading': '32px', '--dg-status': '36px' },
  standard: { '--dg-toolbar': '56px', '--dg-button': '36px', '--dg-heading': '40px', '--dg-status': '48px' },
  roomy: { '--dg-toolbar': '56px', '--dg-button': '36px', '--dg-heading': '40px', '--dg-status': '48px' },
}

export function DataGrid<T extends object>({
  name,
  rowsAreCalled = 'rows',
  rows,
  columns,
  rowId,
  startingSize = 'standard',
  showSizeButton = true,
  rememberSizeAs,
  startingOrder,
  showSortLabel = true,
  tickBoxes = false,
  theme = 'app',
  maxHeight = 'min(800px, 85dvh)',
  className,
}: DataGridProps<T>) {
  const titleId = useId()
  const [size, setSize] = useRememberedSize(startingSize, rememberSizeAs)
  const [start] = useState(startingOrder)
  const [order, setOrder] = useState(start)
  const table = useGridTable({ rows, columns, rowId, order })
  const sortedRows = table.getRowModel().rows
  const ticked = table.state.rowSelection
  const tickedCount = Object.keys(ticked).length
  const allTicked = tickedCount > 0 && tickedCount === sortedRows.length

  const scrollRef = useRef<HTMLDivElement>(null)
  const gridWidth = useGridWidth(scrollRef)
  const isNarrow = gridWidth < NARROW
  const keeps = chooseKeeps(columns, size, gridWidth, tickBoxes)
  const layout = useMemo(
    () => placeColumns(columns, size, isNarrow, keeps, tickBoxes),
    [columns, size, isNarrow, keeps, tickBoxes],
  )

  const rowHeight = ROW_HEIGHT[size]
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: sortedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    getItemKey: (index) => sortedRows[index]?.id ?? index,
    overscan: 10,
  })
  const visible = useVisibleRows(scrollRef, virtualizer, rowHeight, sortedRows.length)

  // A new size keeps the same row at the top. A new order starts from the top.
  const topRow = useRef(0)
  topRow.current = Math.max(0, visible.first - 1)
  const lastSize = useRef(size)
  useLayoutEffect(() => {
    if (lastSize.current === size) return
    lastSize.current = size
    const top = topRow.current
    virtualizer.measure()
    if (top > 0) virtualizer.scrollToIndex(top, { align: 'start' })
  }, [size, virtualizer])
  const changeOrder = useCallback((next: StartingOrder | undefined) => {
    setOrder(next)
    scrollRef.current?.scrollTo({ top: 0 })
  }, [])

  const drawn = virtualizer.getVirtualItems()
  const above = drawn[0]?.start ?? 0
  const below = virtualizer.getTotalSize() - (drawn[drawn.length - 1]?.end ?? 0)
  const columnCount = layout.columns.length + (layout.tick ? 1 : 0)

  // The label needs a cell of its own, so a total in the very first column is not shown.
  const hasTotal = sortedRows.length > 0 && layout.columns.findIndex(({ column }) => column.total) > 0

  const orderColumn = columns.find((column) => column.id === order?.column)
  const orderWords = order && orderColumn ? describeDirection(orderColumn, order.direction) : ''
  const showsLabel = showSortLabel && orderColumn && !isSameOrder(order, start)

  return (
    <Tooltip.Provider delayDuration={500}>
      <section
        aria-labelledby={titleId}
        data-size={size}
        data-theme={theme === 'app' ? undefined : theme}
        style={{ ...FRAME[size], maxHeight } as CSSProperties}
        className={cn(
          'dg @container relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-dg-border-neutral-1 bg-dg-surface-solid-3 text-sm/5 text-dg-text-neutral-1',
          className,
        )}
      >
        <div className="flex h-(--dg-toolbar) shrink-0 items-center justify-between gap-3 border-b border-dg-border-neutral-1 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <h2 id={titleId} className="text-base/6 font-semibold whitespace-nowrap">
              {name}
            </h2>
            <span className="text-dg-text-neutral-2">{rows.length.toLocaleString('en-US')}</span>
            {showsLabel && (
              <button
                type="button"
                onClick={() => changeOrder(start)}
                aria-label={`Sorted by ${orderColumn.header}, ${orderWords}. Go back to the starting order`}
                className="flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg bg-dg-action-secondary-surface-rest px-2.5 text-dg-action-secondary-text-rest outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="truncate">
                  <span className="@max-[640px]:hidden">Sorted by </span>
                  {orderColumn.header}, {orderWords}
                </span>
                <X aria-hidden className="size-3.5 shrink-0" />
              </button>
            )}
          </div>
          {showSizeButton && <SizeButton size={size} theme={theme} onSizeChange={setSize} />}
        </div>

        <div
          ref={scrollRef}
          role="group"
          aria-label={`${name}, scrolling area`}
          tabIndex={0}
          onScroll={(event) => event.currentTarget.toggleAttribute('data-slid', event.currentTarget.scrollLeft > 0)}
          className="dg-scroll @container relative min-h-0 flex-auto overflow-auto overscroll-x-contain outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <table
            aria-labelledby={titleId}
            aria-rowcount={sortedRows.length + 1 + (hasTotal ? 1 : 0)}
            style={{ minWidth: layout.minWidth }}
            className="w-full table-fixed border-separate border-spacing-0"
          >
            <thead className="sticky top-0 z-3">
              <tr aria-rowindex={1}>
                {layout.tick && (
                  <th
                    scope="col"
                    style={{ width: layout.tick.width, left: layout.tick.keptAt }}
                    className={cn(
                      'relative h-(--dg-heading) border-b border-dg-border-neutral-1 p-0',
                      size === 'compact' ? 'border-r bg-dg-surface-solid-2' : 'bg-dg-surface-solid-3',
                      layout.tick.keptAt !== undefined && 'sticky z-10',
                    )}
                  >
                    <TickBox
                      label={`Select all ${rowsAreCalled}`}
                      checked={allTicked}
                      mixed={tickedCount > 0 && !allTicked}
                      onChange={table.getToggleAllRowsSelectedHandler()}
                    />
                  </th>
                )}
                {layout.columns.map((placed, index) => (
                  <GridHeading
                    key={placed.column.id}
                    placed={placed}
                    size={size}
                    theme={theme}
                    isLast={index === layout.columns.length - 1}
                    order={order}
                    start={start}
                    onOrderChange={changeOrder}
                  />
                ))}
              </tr>
            </thead>
            <tbody>
              {above > 0 && <Gap height={above} columns={columnCount} />}
              {drawn.map(({ index }) => {
                const row = sortedRows[index]
                if (!row) return null
                return (
                  <GridRow
                    key={row.id}
                    row={row}
                    index={index}
                    isTicked={ticked[row.id] === true}
                    isLast={index === sortedRows.length - 1}
                    size={size}
                    layout={layout}
                    tickLabel={`Select ${row.id}`}
                    // Only Roomy rows differ in height, so only those are measured.
                    measure={size === 'roomy' ? virtualizer.measureElement : undefined}
                  />
                )
              })}
              {below > 0 && <Gap height={below} columns={columnCount} />}
            </tbody>
            {hasTotal && (
              <GridTotal
                rows={rows}
                layout={layout}
                size={size}
                label={`Total of ${rows.length.toLocaleString('en-US')} ${rowsAreCalled}`}
              />
            )}
          </table>
        </div>
        <FullTextTip within={scrollRef} theme={theme} />

        <div
          className={cn(
            'flex h-(--dg-status) shrink-0 items-center justify-between gap-4 px-4 whitespace-nowrap text-dg-text-neutral-2 tabular-nums',
            size === 'compact' && 'bg-dg-surface-solid-2',
          )}
        >
          <span data-testid="visible-rows">
            {sortedRows.length === 0
              ? `No ${rowsAreCalled} yet`
              : `Rows ${visible.first.toLocaleString('en-US')} to ${visible.last.toLocaleString('en-US')} of ${rows.length.toLocaleString('en-US')}`}
          </span>
          {tickedCount > 0 && <span>{tickedCount.toLocaleString('en-US')} selected</span>}
        </div>
        <p aria-live="polite" className="sr-only">
          {orderColumn ? `Sorted by ${orderColumn.header}, ${orderWords}` : ''}
        </p>
      </section>
    </Tooltip.Provider>
  )
}

/** Stands in for the rows that are out of view, so the slider has the right length. */
function Gap({ height, columns }: { height: number; columns: number }) {
  return (
    <tr aria-hidden>
      <td colSpan={columns} className="p-0" style={{ height }} />
    </tr>
  )
}
