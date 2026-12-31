import type { LucideIcon } from 'lucide-react'
import { cn } from './cn'
import type { GridButton } from './types'

type GridMessageProps = {
  icon: LucideIcon
  title: string
  text: string
  button?: GridButton
  /** Makes the button dark, for the one thing people most likely want to do. */
  isMainButton?: boolean
}

/** Stands where the rows would be, and says what happened and what to do next. */
export function GridMessage({ icon: Icon, title, text, button, isMainButton = false }: GridMessageProps) {
  return (
    <div
      data-testid="message"
      className="flex min-h-60 flex-col items-center justify-center gap-4 px-6 py-12 text-center"
    >
      <Icon aria-hidden className="size-6 text-dg-text-neutral-2" />
      <div className="flex max-w-full flex-col gap-1 text-balance break-words">
        <p className="font-medium">{title}</p>
        <p className="text-dg-text-neutral-2">{text}</p>
      </div>
      {button && (
        <button
          type="button"
          onClick={button.onClick}
          className={cn(
            'h-9 cursor-pointer rounded-[10px] px-3 font-medium outline-dg-border-focus-1 focus-visible:outline-2 focus-visible:outline-offset-2',
            isMainButton
              ? 'bg-dg-action-primary-surface-rest text-dg-action-primary-text-rest'
              : 'bg-dg-action-secondary-surface-rest text-dg-action-secondary-text-rest active:bg-dg-action-secondary-surface-clicked',
          )}
        >
          {button.label}
        </button>
      )}
    </div>
  )
}
