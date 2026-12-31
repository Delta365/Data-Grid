import { Check } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { cn } from './cn'

/** How every list that opens from a button looks. */
export const MENU =
  'dg z-50 rounded-[14px] border border-dg-border-neutral-1 bg-dg-surface-menu-1 p-[5px] text-sm/5 text-dg-text-neutral-1 shadow-[0_12px_32px_-8px_rgb(10_10_10/0.16)]'

/** One line in such a list, with a tick when it is the one in use. */
export function MenuChoice({ value, name, about }: { value: string; name: string; about?: string }) {
  return (
    <DropdownMenu.RadioItem
      value={value}
      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 outline-none select-none data-[state=checked]:bg-dg-action-item-surface-selected data-highlighted:bg-dg-action-item-surface-clicked"
    >
      <span className="flex flex-col">
        <span className={cn(about && 'font-medium')}>{name}</span>
        {about && <span className="text-xs/4 text-dg-text-neutral-2">{about}</span>}
      </span>
      <DropdownMenu.ItemIndicator>
        <Check aria-hidden className="size-4" />
      </DropdownMenu.ItemIndicator>
    </DropdownMenu.RadioItem>
  )
}
