import { useState } from 'react'
import type { GridStatus } from './types'

/** How it went after a refresh failed. Nothing to say when none did. */
export type Refresh = 'failed' | 'trying' | 'worked' | undefined

export function nextRefresh(before: Refresh, status: GridStatus): Refresh {
  if (status === 'error') return 'failed'
  const isAfterFailure = before === 'failed' || before === 'trying'
  if (status === 'loading') return isAfterFailure ? 'trying' : undefined
  return isAfterFailure || before === 'worked' ? 'worked' : undefined
}

export function useRefresh(status: GridStatus) {
  const [before, setBefore] = useState<Refresh>()
  const refresh = nextRefresh(before, status)
  // Set while drawing and not after it, so an old message never shows for a moment.
  if (refresh !== before) setBefore(refresh)
  return refresh
}
