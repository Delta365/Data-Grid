import { describe, expect, it } from 'vitest'
import {
  countTagsThatFit,
  fitNumber,
  formatChange,
  formatDate,
  formatMoney,
  initials,
  readValue,
} from '../../src/data-grid/values'

describe('how values are written', () => {
  it('shows cents only when there are some', () => {
    expect(formatMoney(1284000, 'USD')).toBe('$1,284,000')
    expect(formatMoney(31900.5, 'USD')).toBe('$31,900.50')
  })
  it('uses a real minus sign', () => {
    expect(formatMoney(-4200, 'USD')).toBe('\u2212$4,200')
    expect(formatChange(-8.6)).toBe('\u22128.6%')
  })
  it('adds a plus to growth but not to zero', () => {
    expect(formatChange(12.4)).toBe('+12.4%')
    expect(formatChange(0)).toBe('0%')
  })
  it('writes dates in full and leaves anything else alone', () => {
    expect(formatDate('2027-01-14')).toBe('14 Jan 2027')
    expect(formatDate('soon')).toBe('soon')
  })
  it('makes initials from one name or several', () => {
    expect(initials('Lucas Moreau')).toBe('LM')
    expect(initials('Annelies van der Berg')).toBe('AB')
    expect(initials('Cher')).toBe('C')
  })
})

describe('numbers that do not fit', () => {
  const money = { kind: 'money', currency: 'USD' } as const
  it('leaves a number alone when there is room', () => {
    expect(fitNumber(money, 1284000, 92)).toEqual({ text: '$1,284,000' })
    expect(fitNumber(money, 31900.5, 92)).toEqual({ text: '$31,900.50' })
  })
  it('shortens the whole number and keeps the full one', () => {
    expect(fitNumber(money, 1284000000.55, 92)).toEqual({ text: '$1.28B', full: '$1,284,000,000.55' })
    expect(fitNumber(money, -98765432.1, 92)).toEqual({ text: '\u2212$98.77M', full: '\u2212$98,765,432.10' })
    expect(fitNumber({ kind: 'change' }, 1250.5, 56)).toEqual({ text: '+1.3K%', full: '+1,250.5%' })
    expect(fitNumber({ kind: 'number', format: { minimumFractionDigits: 2 } }, 1234567, 40).text).toBe('1.23M')
  })
})

describe('empty values', () => {
  const read = (value: unknown) => readValue({ id: 'x', header: 'X', width: 1, kind: 'text' }, { x: value })
  it('treats every kind of nothing the same', () => {
    for (const nothing of [null, undefined, '', [], Number.NaN]) expect(read(nothing)).toBeUndefined()
  })
  it('does not mistake zero or No for nothing', () => {
    expect(read(0)).toBe(0)
    expect(read(false)).toBe(false)
  })
})

describe('tags that fit', () => {
  it('counts the ones that do not', () => {
    expect(countTagsThatFit(['Software', 'Services', 'Multi-year', 'Key account', 'Renewal'], 200)).toBe(2)
    expect(countTagsThatFit(['Hardware', 'Key account'], 200)).toBe(2)
  })
  it('always shows at least one', () => {
    expect(countTagsThatFit(['A very long tag that never fits', 'Two'], 80)).toBe(1)
  })
})
