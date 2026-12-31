import { describe, expect, it } from 'vitest'
import type { ColumnKind, GridColumn } from '../../src/data-grid'
import { compareValues, describeClick, describeDirection, nextOrder } from '../../src/data-grid/sorting'

const column = (kind: ColumnKind<object>): GridColumn<object> => ({ id: 'x', header: 'X', width: 100, ...kind })
const stage = column({ kind: 'choice', choices: [{ value: 'New' }, { value: 'Won' }, { value: 'Lost' }] })
const sort = (one: GridColumn<object>, values: unknown[]) => [...values].sort((a, b) => compareValues(one, a, b))

describe('order of values', () => {
  it('puts text from A to Z, whatever the capitals or accents', () => {
    expect(sort(column({ kind: 'text' }), ['zebra', 'Élise', 'apple', 'Ford'])).toEqual([
      'apple',
      'Élise',
      'Ford',
      'zebra',
    ])
  })
  it('reads numbers inside text as numbers', () => {
    expect(sort(column({ kind: 'text' }), ['DL-10', 'DL-9', 'DL-1042'])).toEqual(['DL-9', 'DL-10', 'DL-1042'])
  })
  it('puts money below zero before zero', () => {
    expect(sort(column({ kind: 'money', currency: 'USD' }), [1180, 0, -4200])).toEqual([-4200, 0, 1180])
  })
  it('follows the order of the list for choices, not the alphabet', () => {
    expect(sort(stage, ['Lost', 'New', 'Won'])).toEqual(['New', 'Won', 'Lost'])
  })
  it('puts a choice that is not on the list last', () => {
    expect(sort(stage, ['Paused', 'Lost', 'New'])).toEqual(['New', 'Lost', 'Paused'])
  })
  it('puts the oldest date and No first', () => {
    expect(sort(column({ kind: 'date' }), ['2027-01-14', '2026-12-04'])).toEqual(['2026-12-04', '2027-01-14'])
    expect(sort(column({ kind: 'yesNo' }), [true, false])).toEqual([false, true])
  })
})

describe('words for an order', () => {
  it('uses the words from the design', () => {
    expect(describeDirection(column({ kind: 'money', currency: 'USD' }), 'asc')).toBe('low to high')
    expect(describeDirection(column({ kind: 'text' }), 'desc')).toBe('Z to A')
    expect(describeDirection(column({ kind: 'date' }), 'desc')).toBe('newest first')
    expect(describeDirection(column({ kind: 'yesNo' }), 'asc')).toBe('No first')
    expect(describeDirection(stage, 'desc')).toBe('Lost to New')
  })
})

describe('the tip on a heading', () => {
  it('reads as a sentence for every kind of column', () => {
    const tip = (one: GridColumn<object>) => describeClick(one, { column: 'x', direction: 'asc' }, undefined, undefined)
    expect(tip(column({ kind: 'money', currency: 'USD' }))).toBe('Sort low to high')
    expect(tip(column({ kind: 'text' }))).toBe('Sort from A to Z')
    expect(tip(column({ kind: 'date' }))).toBe('Sort oldest first')
    expect(tip(column({ kind: 'yesNo' }))).toBe('Sort with No first')
    expect(tip(stage)).toBe('Sort from New to Lost')
  })
  it('says when the click goes back', () => {
    const down = { column: 'x', direction: 'desc' } as const
    expect(describeClick(stage, undefined, down, undefined)).toBe('Go back to the starting order')
  })
})

describe('clicking a heading', () => {
  const start = { column: 'id', direction: 'asc' } as const
  it('goes low to high, high to low, then back to the start', () => {
    const first = nextOrder('amount', start, start)
    const second = nextOrder('amount', first, start)
    expect(first).toEqual({ column: 'amount', direction: 'asc' })
    expect(second).toEqual({ column: 'amount', direction: 'desc' })
    expect(nextOrder('amount', second, start)).toEqual(start)
  })
  it('always changes something, also on the column the table starts with', () => {
    const down = { column: 'id', direction: 'desc' } as const
    expect(nextOrder('id', start, start)).toEqual(down)
    expect(nextOrder('id', down, start)).toEqual(start)
    expect(nextOrder('id', down, down)).toEqual(start)
  })
  it('goes back to no order when the table starts without one', () => {
    expect(nextOrder('id', { column: 'id', direction: 'desc' }, undefined)).toBeUndefined()
  })
})
