import { Check, Rows3 } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import type { GridSize, GridTheme } from './types'

const SIZES: { value: GridSize; name: string; about: string }[] = [
  { value: 'compact', name: 'Compact', about: 'Most rows on screen' },
  { value: 'standard', name: 'Standard', about: 'Good for most work' },
  { value: 'roomy', name: 'Roomy', about: 'Easiest to read' },
]

type SizeButtonProps = {
  size: GridSize
  theme: GridTheme
  onSizeChange: (size: GridSize) => void
}

export function SizeButton({ size, theme, onSizeChange }: SizeButtonProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label="Size"
        className="flex h-(--dg-button) shrink-0 cursor-pointer items-center gap-2 rounded-[10px] bg-dg-action-secondary-surface-rest px-3 font-medium text-dg-action-secondary-text-rest outline-dg-border-focus-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 data-[state=open]:bg-dg-action-secondary-surface-clicked @max-[640px]:px-2.5"
      >
        <Rows3 aria-hidden className="size-4" />
        <span className="@max-[640px]:hidden">Size</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          data-theme={theme === 'app' ? undefined : theme}
          className="dg z-50 w-[252px] rounded-[14px] border border-dg-border-neutral-1 bg-dg-surface-menu-1 p-[5px] text-sm/5 text-dg-text-neutral-1 shadow-[0_12px_32px_-8px_rgb(10_10_10/0.16)]"
        >
          <DropdownMenu.RadioGroup
            value={size}
            onValueChange={(value) => onSizeChange(value as GridSize)}
            className="flex flex-col gap-0.5"
          >
            {SIZES.map((one) => (
              <DropdownMenu.RadioItem
                key={one.value}
                value={one.value}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 outline-none select-none data-highlighted:bg-dg-action-item-surface-clicked data-[state=checked]:bg-dg-action-item-surface-clicked"
              >
                <span className="flex flex-col">
                  <span className="font-medium">{one.name}</span>
                  <span className="text-xs/4 text-dg-text-neutral-2">{one.about}</span>
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden className="size-4" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
