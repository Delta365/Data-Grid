import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { cn } from './cn'
import type { GridSize } from './types'

type RefreshMessageProps = {
  size: GridSize
  title: string
  text: string
  /** A new try is on its way. The message stays until it works. */
  isTrying: boolean
  /** Left out, there is no button. */
  onTryAgain?: () => void
  /** Called when the message goes away while the keyboard was on its button. Must stay the same function. */
  onFocusLost: () => void
  hasLineAbove: boolean
}

/** Says that the rows may be old. It sits below the rows, so nothing moves under the pointer. */
export function RefreshMessage({
  size,
  title,
  text,
  isTrying,
  onTryAgain,
  onFocusLost,
  hasLineAbove,
}: RefreshMessageProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const button = buttonRef.current
    return () => {
      if (button && button === document.activeElement) onFocusLost()
    }
  }, [onFocusLost])

  const isCompact = size === 'compact'
  return (
    <div
      data-testid="refresh-message"
      className={cn(
        'flex min-h-(--dg-status) shrink-0 items-center gap-3 bg-dg-status-warning-surface-1 px-4 text-dg-status-warning-text-1',
        isCompact ? 'py-1' : 'py-2',
        hasLineAbove && 'shadow-[inset_0_1px_0_var(--dg-border-neutral-1)]',
      )}
    >
      <TriangleAlert aria-hidden className="size-4 shrink-0 text-dg-status-warning-icon-1" />
      <div className="flex min-w-0 flex-1 flex-wrap gap-x-2 break-words">
        <p className="font-medium">{title}</p>
        <p>{text}</p>
      </div>
      {onTryAgain && (
        <button
          ref={buttonRef}
          type="button"
          // Not "disabled": that would drop the keyboard out of the grid during the new try.
          aria-disabled={isTrying}
          onClick={isTrying ? undefined : onTryAgain}
          className={cn(
            // As wide in both states, so the words beside it never have to move.
            'flex min-w-24 shrink-0 items-center justify-center gap-1.5 bg-dg-action-secondary-surface-rest px-2.5 font-medium text-dg-action-secondary-text-rest outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2',
            isCompact ? 'h-7 rounded-lg' : 'h-8 rounded-[10px]',
            isTrying ? 'cursor-default' : 'cursor-pointer active:bg-dg-action-secondary-surface-clicked',
          )}
        >
          {isTrying && <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" />}
          {isTrying ? 'Trying…' : 'Try again'}
        </button>
      )}
    </div>
  )
}
