import { useEffect, useMemo, useState } from 'react'
import { DataGrid, type GridStatus } from '../data-grid'
import { dealColumns } from './deal-columns'
import { deals, hardDeals, makeManyDeals, type Deal } from './deals'
import { Switch } from './switch'
import { useColours, type Colours } from './use-colours'

/** What the table has to deal with. "one" is what you get after adding the first deal. */
type Situation = '200' | '10000' | 'hard' | 'loading' | 'none' | 'error' | 'old' | 'one'
type Width = 'full' | 'tablet' | 'phone'

const WIDTHS: Record<Width, string> = { full: '100%', tablet: '768px', phone: '390px' }
const LOADING_TIME = 1500

const dealId = (deal: Deal) => deal.id

function dealsFor(situation: Situation): Deal[] {
  switch (situation) {
    case '200':
    case 'old':
      return deals
    case '10000':
      return makeManyDeals(10000)
    case 'hard':
      return hardDeals
    case 'one':
      return deals.slice(0, 1)
    default:
      return []
  }
}

function statusFor(situation: Situation): GridStatus {
  if (situation === 'loading') return 'loading'
  return situation === 'error' || situation === 'old' ? 'error' : 'ready'
}

/** The page around the grid, for trying it out. None of this is part of the grid itself. */
export function App() {
  const [situation, setSituation] = useState<Situation>('200')
  const [isTryingAgain, setIsTryingAgain] = useState(false)
  const [width, setWidth] = useState<Width>('full')
  const [colours, setColours] = useColours()
  const rows = useMemo(() => dealsFor(situation), [situation])

  // Pretends the second try works, after a short wait.
  useEffect(() => {
    if (!isTryingAgain) return
    const timer = window.setTimeout(() => {
      setSituation('200')
      setIsTryingAgain(false)
    }, LOADING_TIME)
    return () => window.clearTimeout(timer)
  }, [isTryingAgain])

  const show = (next: Situation) => {
    setSituation(next)
    setIsTryingAgain(false)
  }

  return (
    <main className="dg flex h-dvh flex-col gap-3 bg-dg-surface-backdrop-1 p-4 font-sans text-sm/5 text-dg-text-neutral-1 max-sm:p-2">
      <header className="flex shrink-0 flex-wrap items-center gap-2">
        <h1 className="mr-auto font-medium">Data grid, stage 2</h1>
        <Switch<Situation>
          name="What the table shows"
          value={situation}
          onChange={show}
          options={[
            { value: '200', label: '200 deals' },
            { value: '10000', label: '10,000' },
            { value: 'hard', label: 'Long names' },
            { value: 'loading', label: 'Loading' },
            { value: 'none', label: 'No deals' },
            { value: 'error', label: 'Did not load' },
            { value: 'old', label: 'Did not refresh' },
          ]}
        />
        <div className="max-md:hidden">
          <Switch<Width>
            name="Width"
            value={width}
            onChange={setWidth}
            options={[
              { value: 'full', label: 'Full width' },
              { value: 'tablet', label: 'Tablet' },
              { value: 'phone', label: 'Phone' },
            ]}
          />
        </div>
        <Switch<Colours>
          name="Colours"
          value={colours}
          onChange={setColours}
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </header>
      <div className="mx-auto flex min-h-0 w-full flex-1 flex-col" style={{ maxWidth: WIDTHS[width] }}>
        <DataGrid
          name="Deals"
          rowsAreCalled="deals"
          rows={rows}
          columns={dealColumns}
          rowId={dealId}
          status={isTryingAgain ? 'loading' : statusFor(situation)}
          onTryAgain={() => setIsTryingAgain(true)}
          messages={{ empty: { text: 'Add your first deal and it will show up here.' } }}
          emptyButton={{ label: 'Add deal', onClick: () => show('one') }}
          startingOrder={{ column: 'id', direction: 'asc' }}
          showLongTablesChoice
          rememberAs="deals-demo"
          tickBoxes
          maxHeight="100%"
        />
      </div>
    </main>
  )
}
