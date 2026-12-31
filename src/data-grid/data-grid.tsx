import { useVirtualizer } from '@tanstack/react-virtual'
import { Inbox, TriangleAlert } from 'lucide-react'
import { Tooltip } from 'radix-ui'
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BottomBar } from './bottom-bar'
import { cn } from './cn'
import { FullTextTip } from './full-text-tip'
import { GridMessage } from './grid-message'
import { GridRows } from './grid-rows'
import { GridToolbar } from './grid-toolbar'
import { GridTotal } from './grid-total'
import { HeadingRow } from './heading-row'
import { chooseKeeps, NARROW, placeColumns, ROW_HEIGHT } from './layout'
import { LoadingRows } from './loading-rows'
import { rowChoices, usePages } from './pages'
import { RefreshMessage } from './refresh-message'
import { SizeButton } from './size-button'
import { describeDirection, isSameOrder } from './sorting'
import { fixedTheme } from './theme'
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
import { useRefresh } from './use-refresh'
import { useRemembered } from './use-remembered'
import { useVisibleRows } from './use-visible-rows'
import { writeCount } from './values'
import { messageWords, type MessageKind } from './words'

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
  /** What the "Try again" button does when the rows did not load or refresh. Left out, there is no button. */
  onTryAgain?: () => void
  /** A button for when there are no rows yet, such as "Add deal". */
  emptyButton?: GridButton
  /** Your own words for when there are no rows yet, when they did not load, and when a refresh failed. */
  messages?: { empty?: GridWords; error?: GridWords; refresh?: GridWords }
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
  const keepFocus = useCallback(() => sectionRef.current?.focus({ preventScroll: true }), [])

  const hasRows = sortedRows.length > 0
  const isWaiting = !hasRows && status === 'loading'
  const messageKind = hasRows || isWaiting ? undefined : status === 'error' ? 'error' : 'empty'
  const wordsFor = (kind: MessageKind) =>
    messageWords(kind, { rowsAreCalled, canTryAgain: onTryAgain !== undefined, own: messages })
  const message = messageKind && wordsFor(messageKind)

  const refresh = useRefresh(status)
  const refreshMessage = hasRows && (refresh === 'failed' || refresh === 'trying') ? wordsFor('refresh') : undefined

  // The label needs a cell of its own, so a total in the very first column is not shown.
  const hasTotal = layout.columns.findIndex(({ column }) => column.total) > 0

  const orderColumn = columns.find((column) => column.id === order?.column)
  const sortedBy = order && orderColumn && `${orderColumn.header}, ${describeDirection(orderColumn, order.direction)}`
  const showsSortLabel = hasRows && showSortLabel && !isSameOrder(order, start)

  /** What a screen reader says when something changes. */
  const describeTable = () => {
    if (isWaiting) return `Loading ${rowsAreCalled}`
    if (message) return `${message.title}. ${message.text}`
    const parts = [sortedBy && `Sorted by ${sortedBy}`, isPaged && `Page ${pages.page + 1} of ${pages.pageCount}`]
    return parts.filter(Boolean).join('. ')
  }
  const describeRefresh = () => {
    if (refreshMessage) {
      return refresh === 'trying' ? `Loading ${rowsAreCalled}` : `${refreshMessage.title}. ${refreshMessage.text}`
    }
    return hasRows && refresh === 'worked' ? `The ${rowsAreCalled} are up to date` : ''
  }

  return (
    <Tooltip.Provider delayDuration={500}>
      <section
        ref={sectionRef}
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-busy={status === 'loading'}
        data-size={size}
        data-theme={fixedTheme(theme)}
        style={{ ...FRAME[size], maxHeight } as CSSProperties}
        className={cn(
          'dg @container relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-dg-border-neutral-1 bg-dg-surface-solid-3 text-sm/5 text-dg-text-neutral-1 outline-none',
          className,
        )}
      >
        <GridToolbar
          titleId={titleId}
          name={name}
          count={hasRows || status === 'ready' ? rows.length : undefined}
          sortedBy={showsSortLabel ? sortedBy : undefined}
          onClearSort={() => {
            changeOrder(start)
            keepFocus()
          }}
        >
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
        </GridToolbar>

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
          {message && messageKind === 'error' && (
            <GridMessage
              icon={TriangleAlert}
              {...message}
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
          {message && messageKind === 'empty' && (
            <GridMessage icon={Inbox} {...message} button={emptyButton} isMainButton />
          )}
          {!message && (
            <table
              aria-labelledby={titleId}
              aria-rowcount={hasRows ? sortedRows.length + 1 + (hasTotal ? 1 : 0) : undefined}
              style={{ minWidth: layout.minWidth }}
              className="w-full table-fixed border-separate border-spacing-0"
            >
              <HeadingRow
                layout={layout}
                size={size}
                theme={theme}
                order={order}
                start={start}
                onOrderChange={changeOrder}
                tickAll={
                  hasRows
                    ? {
                        label: `Select all ${rowsAreCalled}`,
                        checked: allTicked,
                        mixed: tickedCount > 0 && !allTicked,
                        onChange: table.getToggleAllRowsSelectedHandler(),
                      }
                    : undefined
                }
              />
              {isWaiting && (
                <LoadingRows
                  layout={layout}
                  size={size}
                  count={isPaged ? rowsOnPage : LOADING_ROWS}
                  hasTotal={hasTotal}
                />
              )}
              {hasRows && (
                <GridRows
                  rows={pageRows}
                  virtualizer={virtualizer}
                  rowsBefore={pages.start}
                  ticked={ticked}
                  size={size}
                  layout={layout}
                />
              )}
              {hasRows && hasTotal && (
                <GridTotal
                  rows={rows}
                  layout={layout}
                  size={size}
                  label={rows.length === 1 ? 'Total' : `Total of ${writeCount(rows.length)} ${rowsAreCalled}`}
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

        {refreshMessage && (
          <RefreshMessage
            size={size}
            {...refreshMessage}
            isTrying={refresh === 'trying'}
            onTryAgain={onTryAgain}
            onFocusLost={keepFocus}
            hasLineAbove={!hasTotal || missingRows > 0}
          />
        )}
        {!message && (
          <BottomBar
            size={size}
            theme={theme}
            count={sortedRows.length}
            visible={visible}
            tickedCount={tickedCount}
            loadingText={isWaiting ? `Loading ${rowsAreCalled}` : undefined}
            hasLineAbove={!hasTotal || missingRows > 0 || refreshMessage !== undefined}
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
          {describeTable()}
        </p>
        <p aria-live="polite" className="sr-only">
          {describeRefresh()}
        </p>
      </section>
    </Tooltip.Provider>
  )
}
