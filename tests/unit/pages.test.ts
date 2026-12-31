import { describe, expect, it } from 'vitest'
import { describeRange, findPage, rowChoices } from '../../src/data-grid/pages'

describe('which page a row is on', () => {
  it('finds the page and its first and last row', () => {
    expect(findPage(0, 200, 25, true)).toEqual({ page: 0, pageCount: 8, start: 0, end: 25 })
    expect(findPage(30, 200, 25, true)).toEqual({ page: 1, pageCount: 8, start: 25, end: 50 })
  })
  it('stops at the last page, which can be short', () => {
    expect(findPage(9, 12, 5, true)).toEqual({ page: 1, pageCount: 3, start: 5, end: 10 })
    expect(findPage(500, 12, 5, true)).toEqual({ page: 2, pageCount: 3, start: 10, end: 12 })
  })
  it('has one page when there is nothing, or when the table scrolls', () => {
    expect(findPage(0, 0, 25, true)).toEqual({ page: 0, pageCount: 1, start: 0, end: 0 })
    expect(findPage(90, 200, 25, false)).toEqual({ page: 0, pageCount: 1, start: 0, end: 200 })
  })
})

describe('words at the bottom', () => {
  it('reads well for many rows and for one', () => {
    expect(describeRange(9976, 10000, 10000)).toBe('9,976 to 10,000 of 10,000')
    expect(describeRange(1, 1, 1)).toBe('1 of 1')
  })
})

describe('numbers people can pick from', () => {
  it('always has the one the developer starts with, in order and once', () => {
    expect(rowChoices([50, 10, 25], 30)).toEqual([10, 25, 30, 50])
    expect(rowChoices([10, 25, 0], 25)).toEqual([10, 25])
  })
})
