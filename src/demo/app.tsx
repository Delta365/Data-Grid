import { useMemo, useState } from 'react'
import { DataGrid } from '../data-grid'
import { dealColumns } from './deal-columns'
import { deals, makeManyDeals, type Deal } from './deals'
import { Switch } from './switch'
import { useColours, type Colours } from './use-colours'

type Amount = '200' | '10000'
type Width = 'full' | 'tablet' | 'phone'

const WIDTHS: Record<Width, string> = { full: '100%', tablet: '768px', phone: '390px' }

const dealId = (deal: Deal) => deal.id

/** The page around the grid, for trying it out. None of this is part of the grid itself. */
export function App() {
  const [amount, setAmount] = useState<Amount>('200')
  const [width, setWidth] = useState<Width>('full')
  const [colours, setColours] = useColours()
  const rows = useMemo(() => (amount === '200' ? deals : makeManyDeals(Number(amount))), [amount])

  return (
    <main className="dg flex h-dvh flex-col gap-3 bg-dg-surface-backdrop-1 p-4 font-sans text-sm/5 text-dg-text-neutral-1 max-sm:p-2">
      <header className="flex shrink-0 flex-wrap items-center gap-2">
        <h1 className="mr-auto font-medium">Data grid, stage 1</h1>
        <Switch<Amount>
          name="Number of deals"
          value={amount}
          onChange={setAmount}
          options={[
            { value: '200', label: '200 deals' },
            { value: '10000', label: '10,000' },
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
          key={amount}
          name="Deals"
          rowsAreCalled="deals"
          rows={rows}
          columns={dealColumns}
          rowId={dealId}
          startingOrder={{ column: 'id', direction: 'asc' }}
          rememberSizeAs="deals-demo"
          tickBoxes
          maxHeight="100%"
        />
      </div>
    </main>
  )
}
