import { ChevronDown, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { cn } from './cn'
import { MENU, MenuChoice } from './menu'
import { describeRange, type Pages } from './pages'
import { fixedTheme } from './theme'
import type { GridSize, GridTheme } from './types'
import { writeCount } from './values'

type PageControls = Pages & {
  rowsOnPage: number
  choices: number[]
  onPageChange: (page: number) => void
  onRowsOnPageChange: (rows: number) => void
}

type BottomBarProps = {
  size: GridSize
  theme: GridTheme
  /** Every row in the table, not only the ones in view. */
  count: number
  visible: { first: number; last: number }
  tickedCount: number
  /** Shown instead of everything else, while the rows load. */
  loadingText?: string
  /** Left out, the table is one long scroll. */
  pages?: PageControls
  hasLineAbove: boolean
}

export function BottomBar({
  size,
  theme,
  count,
  visible,
  tickedCount,
  loadingText,
  pages,
  hasLineAbove,
}: BottomBarProps) {
  const isCompact = size === 'compact'
  const ticked = writeCount(tickedCount)
  return (
    <div
      data-testid="bottom-bar"
      className={cn(
        'flex h-(--dg-status) shrink-0 items-center justify-between gap-4 px-4 whitespace-nowrap text-dg-text-neutral-2 tabular-nums',
        isCompact && 'bg-dg-surface-solid-2',
        // A shadow and not a border, because a border would push everything down a little.
        hasLineAbove && 'shadow-[inset_0_1px_0_var(--dg-border-neutral-1)]',
      )}
    >
      {loadingText ? (
        <span>{loadingText}</span>
      ) : pages ? (
        <>
          <div className="flex min-w-0 items-center gap-3">
            <RowsOnPage theme={theme} pages={pages} />
            {tickedCount > 0 && (
              <span className="truncate">
                {ticked} of {writeCount(count)} selected
              </span>
            )}
          </div>
          <div role="group" aria-label="Pages" className="flex items-center gap-2">
            <span data-testid="visible-rows">{describeRange(pages.start + 1, pages.end, count)}</span>
            <Arrow
              label="Previous page"
              icon={ChevronLeft}
              isCompact={isCompact}
              isOff={pages.page === 0}
              onClick={() => pages.onPageChange(pages.page - 1)}
            />
            <Arrow
              label="Next page"
              icon={ChevronRight}
              isCompact={isCompact}
              isOff={pages.page >= pages.pageCount - 1}
              onClick={() => pages.onPageChange(pages.page + 1)}
            />
          </div>
        </>
      ) : (
        <>
          <span data-testid="visible-rows">
            {visible.last > visible.first ? 'Rows' : 'Row'} {describeRange(visible.first, visible.last, count)}
          </span>
          {tickedCount > 0 && <span>{ticked} selected</span>}
        </>
      )}
    </div>
  )
}

function RowsOnPage({ theme, pages }: { theme: GridTheme; pages: PageControls }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span aria-hidden>Rows on a page</span>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger
          aria-label={`Rows on a page, ${pages.rowsOnPage}`}
          className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-dg-action-field-border-rest bg-dg-surface-solid-3 pr-[7px] pl-[9px] text-dg-text-neutral-1 outline-dg-border-focus-1 hover:border-dg-action-field-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 data-[state=open]:border-dg-border-focus-1"
        >
          {pages.rowsOnPage}
          <ChevronDown aria-hidden className="size-3.5 text-dg-text-neutral-2" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side="top"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            data-theme={fixedTheme(theme)}
            className={cn(MENU, 'w-[120px]')}
          >
            <DropdownMenu.RadioGroup
              value={String(pages.rowsOnPage)}
              onValueChange={(value) => pages.onRowsOnPageChange(Number(value))}
              className="flex flex-col gap-0.5"
            >
              {pages.choices.map((choice) => (
                <MenuChoice key={choice} value={String(choice)} name={String(choice)} />
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}

type ArrowProps = { label: string; icon: LucideIcon; isCompact: boolean; isOff: boolean; onClick: () => void }

function Arrow({ label, icon: Icon, isCompact, isOff, onClick }: ArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      // Not "disabled": that would drop the keyboard out of the grid on the last page.
      aria-disabled={isOff}
      onClick={isOff ? undefined : onClick}
      className={cn(
        'flex shrink-0 items-center justify-center bg-dg-action-secondary-surface-rest outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2',
        isCompact ? 'size-7 rounded-lg' : 'size-8 rounded-[10px]',
        isOff
          ? 'cursor-default text-dg-action-secondary-text-inactive'
          : 'cursor-pointer text-dg-action-secondary-text-rest active:bg-dg-action-secondary-surface-clicked',
      )}
    >
      <Icon aria-hidden className="size-4" />
    </button>
  )
}
