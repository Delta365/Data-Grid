import { describe, expect, it } from 'vitest'
import { nextRefresh } from '../../src/data-grid/use-refresh'
import { messageWords } from '../../src/data-grid/words'

describe('how a refresh is going', () => {
  it('says nothing while all is well', () => {
    expect(nextRefresh(undefined, 'ready')).toBeUndefined()
    expect(nextRefresh(undefined, 'loading')).toBeUndefined()
  })
  it('keeps the message during a new try, until one works', () => {
    expect(nextRefresh(undefined, 'error')).toBe('failed')
    expect(nextRefresh('failed', 'loading')).toBe('trying')
    expect(nextRefresh('trying', 'error')).toBe('failed')
    expect(nextRefresh('trying', 'ready')).toBe('worked')
  })
  it('forgets about it at the next refresh', () => {
    expect(nextRefresh('worked', 'ready')).toBe('worked')
    expect(nextRefresh('worked', 'loading')).toBeUndefined()
  })
})

describe('words of a message', () => {
  const deals = { rowsAreCalled: 'deals', canTryAgain: true }

  it('says that the rows may be old', () => {
    expect(messageWords('refresh', deals)).toEqual({
      title: 'The deals did not refresh',
      text: 'What you see may be old.',
    })
  })
  it('says how to try again when there is no button', () => {
    expect(messageWords('refresh', { ...deals, canTryAgain: false }).text).toContain('Reload the page')
    expect(messageWords('error', { ...deals, canTryAgain: false }).text).toContain('reload the page')
  })
  it("uses the developer's own words, and its own for what is left out", () => {
    const own = { refresh: { text: 'Prices are from this morning.' } }
    expect(messageWords('refresh', { ...deals, own })).toEqual({
      title: 'The deals did not refresh',
      text: 'Prices are from this morning.',
    })
  })
})
