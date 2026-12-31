import { useEffect, useState } from 'react'

export type Colours = 'auto' | 'light' | 'dark'

/** Light, dark, or whatever the device or the page around this one asks for. */
export function useColours() {
  const [colours, setColours] = useState<Colours>('auto')

  useEffect(() => {
    const root = document.documentElement
    const device = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => {
      const asked = root.dataset.theme ?? (device.matches ? 'dark' : 'light')
      root.classList.toggle('dark', colours === 'auto' ? asked === 'dark' : colours === 'dark')
    }
    update()
    device.addEventListener('change', update)
    const observer = new MutationObserver(update)
    observer.observe(root, { attributeFilter: ['data-theme'] })
    return () => {
      device.removeEventListener('change', update)
      observer.disconnect()
    }
  }, [colours])

  return [colours, setColours] as const
}
