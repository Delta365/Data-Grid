import { Rows3 } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { cn } from './cn'
import { MENU, MenuChoice } from './menu'
import { fixedTheme } from './theme'
import type { GridSize, GridTheme, LongTables } from './types'

type SizeButtonProps = {
  size: GridSize
  theme: GridTheme
  onSizeChange: (size: GridSize) => void
  /** Left out, people cannot choose between one long scroll and pages. */
  longTables?: { value: LongTables; onChange: (value: LongTables) => void }
}

export function SizeButton({ size, theme, onSizeChange, longTables }: SizeButtonProps) {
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
          data-theme={fixedTheme(theme)}
          className={cn(MENU, 'w-[252px]')}
        >
          <DropdownMenu.RadioGroup
            aria-label="Size"
            value={size}
            onValueChange={(value) => onSizeChange(value as GridSize)}
            className="flex flex-col gap-0.5"
          >
            <MenuChoice value="compact" name="Compact" about="Most rows on screen" />
            <MenuChoice value="standard" name="Standard" about="Good for most work" />
            <MenuChoice value="roomy" name="Roomy" about="Easiest to read" />
          </DropdownMenu.RadioGroup>
          {longTables && (
            <>
              <DropdownMenu.Separator className="my-0.5 h-px bg-dg-border-neutral-1" />
              <DropdownMenu.Label className="px-2.5 py-1.5 text-xs/4 font-medium text-dg-text-neutral-2">
                Long tables
              </DropdownMenu.Label>
              <DropdownMenu.RadioGroup
                aria-label="Long tables"
                value={longTables.value}
                onValueChange={(value) => longTables.onChange(value as LongTables)}
                className="mt-0.5 flex flex-col gap-0.5"
              >
                <MenuChoice value="scroll" name="One long scroll" />
                <MenuChoice value="pages" name="Pages" />
              </DropdownMenu.RadioGroup>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
