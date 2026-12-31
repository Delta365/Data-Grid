import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { fixedTheme } from './theme'
import type { GridTheme } from './types'

const WAIT = 350
const WIDTH = 320
const EDGE = 8

type Tip = { text: string; left: number; top?: number; bottom?: number }

/** The full text of an element that is cut off, or undefined when all of it shows. */
function hiddenText(target: EventTarget | null): { element: HTMLElement; text: string } | undefined {
  if (!(target instanceof Element)) return undefined
  const cell = target.closest('td')
  const element = cell?.querySelector<HTMLElement>('[data-more]')
  if (element?.dataset.more) return { element, text: element.dataset.more }
  const line = target.closest<HTMLElement>('[data-full-text]') ?? cell?.querySelector<HTMLElement>('[data-full-text]')
  if (line && line.scrollWidth > line.clientWidth) return { element: line, text: line.textContent ?? '' }
  return undefined
}

/** Shows the full text when people point at a cell that is cut off. One tip serves every cell. */
export function FullTextTip({ within, theme }: { within: RefObject<HTMLElement | null>; theme: GridTheme }) {
  const [tip, setTip] = useState<Tip>()

  useEffect(() => {
    const area = within.current
    if (!area) return
    let timer = 0
    let current: Element | null = null

    const hide = () => {
      window.clearTimeout(timer)
      current = null
      setTip(undefined)
    }
    const point = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const cell = event.target instanceof Element ? event.target.closest('tbody td, tfoot td') : null
      if (cell === current) return
      hide()
      current = cell
      const found = cell && hiddenText(event.target)
      if (!found) return
      timer = window.setTimeout(() => {
        const box = found.element.getBoundingClientRect()
        const row = found.element.closest('tr')?.getBoundingClientRect() ?? box
        const left = Math.max(EDGE, Math.min(box.left - 1, window.innerWidth - WIDTH - EDGE))
        const fitsBelow = row.bottom + 80 < window.innerHeight
        setTip({
          text: found.text,
          left,
          ...(fitsBelow ? { top: row.bottom + 2 } : { bottom: window.innerHeight - row.top + 2 }),
        })
      }, WAIT)
    }

    area.addEventListener('pointerover', point)
    area.addEventListener('pointerleave', hide)
    area.addEventListener('scroll', hide, { passive: true })
    area.addEventListener('pointerdown', hide)
    return () => {
      window.clearTimeout(timer)
      area.removeEventListener('pointerover', point)
      area.removeEventListener('pointerleave', hide)
      area.removeEventListener('scroll', hide)
      area.removeEventListener('pointerdown', hide)
    }
  }, [within])

  if (!tip) return null
  const { text, ...place } = tip
  return createPortal(
    <div
      aria-hidden
      dir="auto"
      data-testid="full-text"
      data-theme={fixedTheme(theme)}
      style={{ ...place, maxWidth: WIDTH }}
      className="dg pointer-events-none fixed z-50 rounded-[10px] bg-dg-action-primary-surface-rest px-3 py-2 text-xs/4 break-words text-dg-action-primary-text-rest"
    >
      {text}
    </div>,
    document.body,
  )
}
