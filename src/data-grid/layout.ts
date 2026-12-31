import type { GridColumn, GridSize } from './types'

/** Below this width the grid counts as narrow, the size of a phone. */
export const NARROW = 640

const KEPT_SHARE = 0.5
const KEPT_WIDTH_WHEN_NARROW = 168

export const ROW_HEIGHT: Record<GridSize, number> = { compact: 28, standard: 36, roomy: 60 }

const TICK_WIDTH: Record<GridSize, number> = { compact: 44, standard: 44, roomy: 52 }

export type PlacedColumn<T> = {
  column: GridColumn<T>
  paired: GridColumn<T>[]
  /** How wide the column is, written so that it also shares any spare room. */
  width: string
  /** How far from the left it stays put, or undefined when it slides with the rest. */
  keptAt?: string
  isKeptEdge: boolean
}

export type GridLayout<T> = {
  columns: PlacedColumn<T>[]
  /** The narrowest the table gets before it starts to slide. */
  minWidth: number
  tick?: { width: string; keptAt?: string }
}

/** The columns that show in this size. Roomy folds some of them under others. */
export function visibleColumns<T>(columns: GridColumn<T>[], size: GridSize) {
  const shown = columns.filter((column) => !column.hidden)
  if (size !== 'roomy') return shown.map((column) => ({ column, paired: [] as GridColumn<T>[] }))
  const folded = new Set(shown.flatMap((column) => column.roomy?.pairs ?? []))
  return shown
    .filter((column) => !folded.has(column.id) && !column.roomy?.hidden)
    .map((column) => ({
      column,
      paired: (column.roomy?.pairs ?? [])
        .map((id) => columns.find((other) => other.id === id))
        .filter((other) => other !== undefined),
    }))
}

/** The narrowest a column gets, without counting any spare room. */
export function columnWidth<T>(column: GridColumn<T>, size: GridSize) {
  return (size === 'roomy' ? column.roomy?.width : undefined) ?? column.width
}

/** The empty space on both sides of a cell. */
export const CELL_EDGES = 24

/** Which columns stay on the left when the table slides: all the main ones, only the last of them, or none. */
export type Keeps = 'all' | 'last' | 'none'

function measureColumns<T>(columns: GridColumn<T>[], size: GridSize, isNarrow: boolean, hasTicks: boolean) {
  const shown = visibleColumns(columns, size)
  const widths = shown.map(({ column }) => {
    const width = columnWidth(column, size)
    return isNarrow && column.keepInView ? Math.min(width, KEPT_WIDTH_WHEN_NARROW) : width
  })
  const firstLoose = shown.findIndex(({ column }) => !column.keepInView)
  return {
    shown,
    widths,
    tickWidth: hasTicks ? TICK_WIDTH[size] : 0,
    shared: total(widths),
    keptCount: firstLoose === -1 ? shown.length : firstLoose,
  }
}

const total = (widths: number[]) => widths.reduce((sum, width) => sum + width, 0)

/**
 * When the grid is too narrow for every column, the table slides sideways and
 * the main columns stay, as long as that leaves half of the grid for the rest.
 */
export function chooseKeeps<T>(columns: GridColumn<T>[], size: GridSize, gridWidth: number, hasTicks: boolean): Keeps {
  const { widths, tickWidth, shared, keptCount } = measureColumns(columns, size, gridWidth < NARROW, hasTicks)
  const room = gridWidth * KEPT_SHARE
  if (keptCount === 0 || shared + tickWidth <= gridWidth) return 'none'
  if (tickWidth + total(widths.slice(0, keptCount)) <= room) return 'all'
  return (widths[keptCount - 1] ?? 0) <= room ? 'last' : 'none'
}

/** Works out where every column goes and how wide it is. */
export function placeColumns<T>(
  columns: GridColumn<T>[],
  size: GridSize,
  isNarrow: boolean,
  keeps: Keeps,
  hasTicks: boolean,
): GridLayout<T> {
  const { shown, widths, tickWidth, shared, keptCount } = measureColumns(columns, size, isNarrow, hasTicks)
  const minWidth = shared + tickWidth

  // 100cqw is the width of the grid, so the browser shares out any spare room by itself.
  const fluid = (width: number) => `round(down, ${width}px + max(0px, 100cqw - ${minWidth}px) * ${width / shared}, 1px)`

  let before = `${tickWidth}px`
  const placed = shown.map(({ column, paired }, index) => {
    const width = fluid(widths[index] ?? 0)
    const isLastKept = index === keptCount - 1
    const staysWithOthers = keeps === 'all' && index < keptCount
    const staysAlone = keeps === 'last' && isLastKept
    const keptAt = staysWithOthers ? `calc(${before})` : staysAlone ? '0px' : undefined
    before = `${before} + ${width}`
    return { column, paired, width, keptAt, isKeptEdge: keptAt !== undefined && isLastKept }
  })

  return {
    columns: placed,
    minWidth,
    tick: hasTicks ? { width: `${tickWidth}px`, keptAt: keeps === 'all' ? '0px' : undefined } : undefined,
  }
}
