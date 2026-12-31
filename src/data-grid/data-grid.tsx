import { useVirtualizer } from '@tanstack/react-virtual'
import { Inbox, TriangleAlert, X } from 'lucide-react'
import { Tooltip } from 'radix-ui'
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BottomBar } from './bottom-bar'
import { cn } from './cn'
import { FullTextTip } from './full-text-tip'
import { GridHeading } from './grid-heading'
import { GridMessage } from './grid-message'
import { GridRow } from './grid-row'
import { GridTotal } from './grid-total'
import { chooseKeeps, NARROW, placeColumns, ROW_HEIGHT } from './layout'
import { LoadingRows } from './loading-rows'
import { rowChoices, usePages } from './pages'
import { SizeButton } from './size-button'
import { describeDirection, isSameOrder } from './sorting'
import { TickBox } from './tick-box'
import type {
  GridButton,
  GridColumn,
  GridSize,
  GridStatus,
  GridTheme,
  GridWords,
  LongTables,
  StartingOrder,
} from './types'
import { useGridTable } from './use-grid-table'
import { useGridWidth } from './use-grid-width'
import { useRemembered } from './use-remembered'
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
  /** Whether the rows are there, still loading, or did not come. Rows you already have stay on screen. */
  status?: GridStatus
  /** What the "Try again" button does when the rows did not load. Left out, there is no button. */
  onTryAgain?: () => void
  /** A button for when there are no rows yet, such as "Add deal". */
  emptyButton?: GridButton
  /** Your own words for when there are no rows yet, or when they did not load. */
  messages?: { empty?: GridWords; error?: GridWords }
  /** The size people see first. */
  startingSize?: GridSize
  /** Lets people switch size from the toolbar. */
  showSizeButton?: boolean
  /** One long scroll, or pages. A phone always scrolls. */
  longTables?: LongTables
  /** How many rows a page has to start with. */
  rowsOnPage?: number
  /** The numbers of rows people can pick from. */
  rowsOnPageChoices?: number[]
  /** Lets people choose between one long scroll and pages, in the Size list. */
  showLongTablesChoice?: boolean
  /** Remembers what each person picks in the Size list and at the bottom, under this name. */
  rememberAs?: string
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

const SIZES: GridSize[] = ['compact', 'standard', 'roomy']
const LONG_TABLES: LongTables[] = ['scroll', 'pages']
const ROWS_ON_PAGE = [10, 25, 50, 100]

/** Enough grey rows to fill a tall screen. */
const LOADING_ROWS = 40

export function DataGrid<T extends object>({
  name,
  rowsAreCalled = 'rows',
  rows,
  columns,
  rowId,
  status = 'ready',
  onTryAgain,
  emptyButton,
  messages,
  startingSize = 'standard',
  showSizeButton = true,
  longTables: startingLongTables = 'scroll',
  rowsOnPage: startingRowsOnPage = 25,
  rowsOnPageChoices = ROWS_ON_PAGE,
  showLongTablesChoice = false,
  rememberAs,
  startingOrder,
  showSortLabel = true,
  tickBoxes = false,
  theme = 'app',
  maxHeight = 'min(800px, 85dvh)',
  className,
}: DataGridProps<T>) {
  const titleId = useId()
  const choices = rowChoices(rowsOnPageChoices, startingRowsOnPage)
  const keyFor = (what: string) => (rememberAs ? `data-grid:${rememberAs}:${what}` : undefined)
  const [size, setSize] = useRemembered(startingSize, SIZES, keyFor('size'))
  const [chosenLongTables, setLongTables] = useRemembered(
    startingLongTables,
    LONG_TABLES,
    showLongTablesChoice ? keyFor('long-tables') : undefined,
  )
  const longTables = showLongTablesChoice ? chosenLongTables : startingLongTables
  const [rowsOnPage, setRowsOnPage] = useRemembered(startingRowsOnPage, choices, keyFor('rows-on-page'))
  const [start] = useState(startingOrder)
  const [order, setOrder] = useState(start)
  const table = useGridTable({ rows, columns, rowId, order })
  const sortedRows = table.getRowModel().rows
  const ticked = table.state.rowSelection
  const tickedCount = useMemo(() => sortedRows.filter((row) => ticked[row.id]).length, [sortedRows, ticked])
  const allTicked = tickedCount > 0 && tickedCount === sortedRows.length

  const sectionRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const gridWidth = useGridWidth(scrollRef)
  const isNarrow = gridWidth < NARROW
  const keeps = chooseKeeps(columns, size, gridWidth, tickBoxes)
  const layout = useMemo(
    () => placeColumns(columns, size, isNarrow, keeps, tickBoxes),
    [columns, size, isNarrow, keeps, tickBoxes],
  )

  // Small page buttons are hard to tap, so a phone always scrolls.
  const isPaged = longTables === 'pages' && !isNarrow
  const pages = usePages(sortedRows.length, rowsOnPage, isPaged)
  const { goToRow } = pages
  const pageRows = isPaged ? sortedRows.slice(pages.start, pages.end) : sortedRows
  const missingRows = pages.pageCount > 1 ? rowsOnPage - pageRows.length : 0

  const rowHeight = ROW_HEIGHT[size]
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: pageRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    getItemKey: (index) => pageRows[index]?.id ?? index,
    overscan: 10,
  })
  const visible = useVisibleRows(scrollRef, virtualizer, rowHeight, pageRows.length)

  // A new size, or another way through the rows, keeps the same row at the top.
  const heldRow = useRef<number>(undefined)
  const holdPlace = () => {
    heldRow.current = pages.start + Math.max(0, visible.first - 1)
    goToRow(heldRow.current)
  }
  const pageStart = useRef(0)
  pageStart.current = pages.start
  useLayoutEffect(() => {
    if (heldRow.current === undefined) return
    const top = heldRow.current - pageStart.current
    heldRow.current = undefined
    virtualizer.measure()
    if (top > 0) virtualizer.scrollToIndex(top, { align: 'start' })
    else scrollRef.current?.scrollTo({ top: 0 })
  }, [size, isPaged, rowsOnPage, virtualizer])

  // A new page or a new order starts from the top.
  const showFrom = useCallback(
    (row: number) => {
      goToRow(row)
      scrollRef.current?.scrollTo({ top: 0 })
    },
    [goToRow],
  )
  const changeOrder = useCallback(
    (next: StartingOrder | undefined) => {
      setOrder(next)
      showFrom(0)
    },
    [showFrom],
  )

  /** For a button that goes away when it is used, so the keyboard stays with the grid. */
  const keepFocus = () => sectionRef.current?.focus({ preventScroll: true })

  const drawn = virtualizer.getVirtualItems()
  const above = drawn[0]?.start ?? 0
  const below = virtualizer.getTotalSize() - (drawn[drawn.length - 1]?.end ?? 0)
  const columnCount = layout.columns.length + (layout.tick ? 1 : 0)

  const hasRows = sortedRows.length > 0
  const isWaiting = !hasRows && status === 'loading'
  const message = hasRows || isWaiting ? undefined : status === 'error' ? 'error' : 'empty'
  const words = {
    empty: { title: `No ${rowsAreCalled} yet`, text: `New ${rowsAreCalled} will show up here.`, ...messages?.empty },
    error: {
      title: `The ${rowsAreCalled} did not load`,
      text: `Check your connection, then ${onTryAgain ? 'try again' : 'reload the page'}.`,
      ...messages?.error,
    },
  }

  // The label needs a cell of its own, so a total in the very first column is not shown.
  const hasTotal = layout.columns.findIndex(({ column }) => column.total) > 0

  const orderColumn = columns.find((column) => column.id === order?.column)
  const orderWords = order && orderColumn ? describeDirection(orderColumn, order.direction) : ''
  const showsLabel = hasRows && showSortLabel && orderColumn && !isSameOrder(order, start)

  const spoken = isWaiting
    ? `Loading ${rowsAreCalled}`
    : message
      ? `${words[message].title}. ${words[message].text}`
      : [
          orderColumn && `Sorted by ${orderColumn.header}, ${orderWords}`,
          isPaged && `Page ${pages.page + 1} of ${pages.pageCount}`,
        ]
          .filter(Boolean)
          .join('. ')

  return (
    <Tooltip.Provider delayDuration={500}>
      <section
        ref={sectionRef}
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-busy={status === 'loading'}
        data-size={size}
        data-theme={theme === 'app' ? undefined : theme}
        style={{ ...FRAME[size], maxHeight } as CSSProperties}
        className={cn(
          'dg @container relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-dg-border-neutral-1 bg-dg-surface-solid-3 text-sm/5 text-dg-text-neutral-1 outline-none',
          className,
        )}
      >
        <div className="flex h-(--dg-toolbar) shrink-0 items-center justify-between gap-3 border-b border-dg-border-neutral-1 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <h2 id={titleId} className="min-w-0 truncate text-base/6 font-semibold">
              {name}
            </h2>
            {(hasRows || status === 'ready') && (
              <span className="text-dg-text-neutral-2 tabular-nums">{rows.length.toLocaleString('en-US')}</span>
            )}
            {showsLabel && (
              <button
                type="button"
                onClick={() => {
                  changeOrder(start)
                  keepFocus()
                }}
                aria-label={`Sorted by ${orderColumn.header}, ${orderWords}. Go back to the starting order`}
                className="flex h-8 min-w-0 shrink-100 cursor-pointer items-center gap-1.5 rounded-lg bg-dg-action-secondary-surface-rest px-2.5 text-dg-action-secondary-text-rest outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="truncate">
                  <span className="@max-[640px]:hidden">Sorted by </span>
                  {orderColumn.header}, {orderWords}
                </span>
                <X aria-hidden className="size-3.5 shrink-0" />
              </button>
            )}
          </div>
          {showSizeButton && (
            <SizeButton
              size={size}
              theme={theme}
              onSizeChange={(next) => {
                holdPlace()
                setSize(next)
              }}
              longTables={
                showLongTablesChoice && !isNarrow
                  ? {
                      value: longTables,
                      onChange: (next) => {
                        holdPlace()
                        setLongTables(next)
                      },
                    }
                  : undefined
              }
            />
          )}
        </div>

        <div
          ref={scrollRef}
          {...(hasRows && { role: 'group', 'aria-label': `${name}, scrolling area`, tabIndex: 0 })}
          onScroll={(event) => event.currentTarget.toggleAttribute('data-slid', event.currentTarget.scrollLeft > 0)}
          className={cn(
            'dg-scroll @container relative min-h-0 flex-auto overscroll-x-contain outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:-outline-offset-2',
            isWaiting ? 'overflow-hidden' : 'overflow-auto',
            message && 'flex flex-col justify-center',
          )}
        >
          {message === 'error' && (
            <GridMessage
              icon={TriangleAlert}
              {...words.error}
              button={
                onTryAgain && {
                  label: 'Try again',
                  onClick: () => {
                    onTryAgain()
                    keepFocus()
                  },
                }
              }
            />
          )}
          {message === 'empty' && <GridMessage icon={Inbox} {...words.empty} button={emptyButton} isMainButton />}
          {!message && (
            <table
              aria-labelledby={titleId}
              aria-rowcount={hasRows ? sortedRows.length + 1 + (hasTotal ? 1 : 0) : undefined}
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
                      {hasRows ? (
                        <TickBox
                          label={`Select all ${rowsAreCalled}`}
                          checked={allTicked}
                          mixed={tickedCount > 0 && !allTicked}
                          onChange={table.getToggleAllRowsSelectedHandler()}
                        />
                      ) : (
                        <span className="sr-only">Select</span>
                      )}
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
              {isWaiting && (
                <LoadingRows
                  layout={layout}
                  size={size}
                  count={isPaged ? rowsOnPage : LOADING_ROWS}
                  hasTotal={hasTotal}
                />
              )}
              {hasRows && (
                <tbody>
                  {above > 0 && <Gap height={above} columns={columnCount} />}
                  {drawn.map(({ index }) => {
                    const row = pageRows[index]
                    if (!row) return null
                    return (
                      <GridRow
                        key={row.id}
                        row={row}
                        index={index}
                        rowNumber={pages.start + index + 1}
                        isTicked={ticked[row.id] === true}
                        isLast={index === pageRows.length - 1}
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
              )}
              {hasRows && hasTotal && (
                <GridTotal
                  rows={rows}
                  layout={layout}
                  size={size}
                  label={
                    rows.length === 1 ? 'Total' : `Total of ${rows.length.toLocaleString('en-US')} ${rowsAreCalled}`
                  }
                />
              )}
            </table>
          )}
        </div>
        <FullTextTip within={scrollRef} theme={theme} />

        {/* A last page with fewer rows leaves room, so the page buttons stay under the pointer. It gives way first when the screen is short. */}
        {missingRows > 0 && (
          <div aria-hidden className="min-h-0 grow-0 shrink-9999" style={{ flexBasis: missingRows * rowHeight }} />
        )}

        {!message && (
          <BottomBar
            size={size}
            theme={theme}
            count={sortedRows.length}
            visible={visible}
            tickedCount={tickedCount}
            loadingText={isWaiting ? `Loading ${rowsAreCalled}` : undefined}
            hasLineAbove={!hasTotal || missingRows > 0}
            pages={
              isPaged
                ? {
                    ...pages,
                    rowsOnPage,
                    choices,
                    onPageChange: (page) => showFrom(page * rowsOnPage),
                    onRowsOnPageChange: (next) => {
                      holdPlace()
                      setRowsOnPage(next)
                    },
                  }
                : undefined
            }
          />
        )}
        <p aria-live="polite" className="sr-only">
          {spoken}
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
