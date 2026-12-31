import { cn } from './cn'
import { cellLook } from './grid-row'
import type { GridLayout } from './layout'
import type { GridSize } from './types'
import { isRightAligned } from './values'

const LENGTHS = ['70%', '55%', '82%', '48%', '64%']

type LoadingRowsProps<T> = {
  layout: GridLayout<T>
  size: GridSize
  count: number
  hasTotal: boolean
}

/** Grey bars where the values will be, in the real columns, so nothing jumps when the rows arrive. */
export function LoadingRows<T>({ layout, size, count, hasTotal }: LoadingRowsProps<T>) {
  const { columns, tick } = layout
  return (
    <>
      <tbody aria-hidden className="dg-waiting" data-testid="loading">
        {Array.from({ length: count }, (_, row) => (
          <tr key={row}>
            {tick && (
              <td className={cellLook(size, false)}>
                <span className="mx-auto block size-4 rounded bg-dg-tag-surface-1" />
              </td>
            )}
            {columns.map(({ column }, index) => (
              <td key={column.id} className={cellLook(size, false)}>
                <span
                  className={cn(
                    'block h-3 rounded-md bg-dg-tag-surface-1',
                    isRightAligned(column) && !(size === 'roomy' && column.kind === 'progress') && 'ml-auto',
                  )}
                  style={{ width: LENGTHS[(row * 3 + index * 2) % LENGTHS.length] }}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {hasTotal && (
        <tfoot aria-hidden className="sticky bottom-0 z-2">
          <tr>
            <td
              colSpan={columns.length + (tick ? 1 : 0)}
              className={cn(
                'border-y border-dg-border-neutral-1 bg-dg-surface-solid-3 bg-[linear-gradient(var(--dg-surface-glass-3),var(--dg-surface-glass-3))]',
                size === 'compact' ? 'h-7' : 'h-9',
              )}
            />
          </tr>
        </tfoot>
      )}
    </>
  )
}
