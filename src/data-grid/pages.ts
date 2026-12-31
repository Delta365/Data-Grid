import { useState } from 'react'

export type Pages = {
  /** The page people are on, counted from 0. */
  page: number
  pageCount: number
  /** The first row on this page, counted from 0, and the first one after it. */
  start: number
  end: number
}

/** Which rows are on the page that holds a certain row. Without pages, everything is on one. */
export function findPage(row: number, count: number, rowsOnPage: number, isPaged: boolean): Pages {
  if (!isPaged) return { page: 0, pageCount: 1, start: 0, end: count }
  const pageCount = Math.max(1, Math.ceil(count / rowsOnPage))
  const page = Math.min(Math.floor(row / rowsOnPage), pageCount - 1)
  const start = page * rowsOnPage
  return { page, pageCount, start, end: Math.min(start + rowsOnPage, count) }
}

/**
 * Remembers a row, not a page number. When people pick another number of rows,
 * they stay with the rows they were looking at.
 */
export function usePages(count: number, rowsOnPage: number, isPaged: boolean) {
  const [row, goToRow] = useState(0)
  return { ...findPage(row, count, rowsOnPage, isPaged), goToRow }
}

/** The numbers people can pick from, in order, always with the one the developer starts with. */
export function rowChoices(choices: number[], start: number) {
  return [...new Set([...choices, start])].filter((choice) => choice >= 1).sort((a, b) => a - b)
}

const written = (value: number) => value.toLocaleString('en-US')

/** "1 to 25 of 200", or "1 of 1" when there is only one. */
export function describeRange(first: number, last: number, count: number) {
  return `${written(first)}${last > first ? ` to ${written(last)}` : ''} of ${written(count)}`
}
