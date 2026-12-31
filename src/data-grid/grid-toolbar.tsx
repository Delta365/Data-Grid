import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { writeCount } from './values'

type GridToolbarProps = {
  titleId: string
  name: string
  /** How many rows there are. Left out while nobody knows yet. */
  count?: number
  /** How the table is sorted, in words, such as "Amount, high to low". Left out, there is no label. */
  sortedBy?: string
  onClearSort: () => void
  /** The buttons on the right. */
  children: ReactNode
}

export function GridToolbar({ titleId, name, count, sortedBy, onClearSort, children }: GridToolbarProps) {
  return (
    <div className="flex h-(--dg-toolbar) shrink-0 items-center justify-between gap-3 border-b border-dg-border-neutral-1 px-4">
      <div className="flex min-w-0 items-center gap-3">
        <h2 id={titleId} className="min-w-0 truncate text-base/6 font-semibold">
          {name}
        </h2>
        {count !== undefined && <span className="text-dg-text-neutral-2 tabular-nums">{writeCount(count)}</span>}
        {sortedBy && (
          <button
            type="button"
            onClick={onClearSort}
            aria-label={`Sorted by ${sortedBy}. Go back to the starting order`}
            className="flex h-8 min-w-0 shrink-100 cursor-pointer items-center gap-1.5 rounded-lg bg-dg-action-secondary-surface-rest px-2.5 text-dg-action-secondary-text-rest outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="truncate">
              <span className="@max-[640px]:hidden">Sorted by </span>
              {sortedBy}
            </span>
            <X aria-hidden className="size-3.5 shrink-0" />
          </button>
        )}
      </div>
      {children}
    </div>
  )
}
