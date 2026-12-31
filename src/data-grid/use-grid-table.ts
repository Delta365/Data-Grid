import {
  createSortedRowModel,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { compareValues } from './sorting'
import type { GridColumn, StartingOrder } from './types'
import { readValue } from './values'

/** The parts of TanStack Table the grid uses. Later stages add filtering, grouping and more here. */
export const gridFeatures = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  sortedRowModel: createSortedRowModel(),
})

type UseGridTableOptions<T> = {
  rows: T[]
  columns: GridColumn<T>[]
  rowId: (row: T) => string
  order: StartingOrder | undefined
}

/** Hands the rows and columns to TanStack Table, which sorts them and remembers what is ticked. */
export function useGridTable<T extends object>({ rows, columns, rowId, order }: UseGridTableOptions<T>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const definitions = useMemo(
    () =>
      columns.map((column): ColumnDef<typeof gridFeatures, T> => ({
        id: column.id,
        accessorFn: (row) => readValue(column, row),
        sortFn: (a, b, id) => compareValues(column, a.getValue(id), b.getValue(id)),
        sortUndefined: 'last',
      })),
    [columns],
  )
  const sorting = useMemo(() => (order ? [{ id: order.column, desc: order.direction === 'desc' }] : []), [order])

  return useTable({
    features: gridFeatures,
    data: rows,
    columns: definitions,
    getRowId: rowId,
    state: { sorting, rowSelection },
    onRowSelectionChange: setRowSelection,
  })
}
