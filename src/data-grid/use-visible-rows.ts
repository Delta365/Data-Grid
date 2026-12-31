import type { Virtualizer } from '@tanstack/react-virtual'
import { useEffect, useState, type RefObject } from 'react'

type VisibleRows = { first: number; last: number }

/**
 * Which rows people can see right now, counted from 1. A row counts once at
 * least half of it shows between the headings and the total.
 */
export function useVisibleRows(
  scrollRef: RefObject<HTMLDivElement | null>,
  virtualizer: Virtualizer<HTMLDivElement, HTMLTableRowElement>,
  rowHeight: number,
  count: number,
): VisibleRows {
  const [visible, setVisible] = useState<VisibleRows>({ first: 0, last: 0 })

  useEffect(() => {
    const area = scrollRef.current
    if (!area) return
    let frame = 0

    const update = () => {
      frame = 0
      const covered = [...area.querySelectorAll<HTMLElement>('thead, tfoot')]
        .map((part) => part.offsetHeight)
        .reduce((sum, height) => sum + height, 0)
      const top = area.scrollTop
      const bottom = Math.max(top, top + area.clientHeight - covered)
      const first = virtualizer.getVirtualItemForOffset(top + rowHeight / 2)
      const last = virtualizer.getVirtualItemForOffset(bottom - rowHeight / 2)
      const next = { first: count && first ? first.index + 1 : 0, last: count && last ? last.index + 1 : 0 }
      setVisible((before) => (before.first === next.first && before.last === next.last ? before : next))
    }
    const plan = () => {
      frame ||= requestAnimationFrame(update)
    }

    plan()
    area.addEventListener('scroll', plan, { passive: true })
    const observer = new ResizeObserver(plan)
    observer.observe(area)
    return () => {
      cancelAnimationFrame(frame)
      area.removeEventListener('scroll', plan)
      observer.disconnect()
    }
  }, [scrollRef, virtualizer, rowHeight, count])

  return visible
}
